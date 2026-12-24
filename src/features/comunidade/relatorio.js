import { diaDe, somarDias, textoDoDia } from './gantt'

/**
 * Relatório do grupo a partir do Gantt: andamento geral, cada sprint, cada
 * integrante e o burndown (tarefas que faltam, dia a dia, contra o ideal).
 * Uma tarefa conta como feita no dia em que foi para o "Feito".
 */

const DIA = 86400000
const diasEntre = (de, ate) => Math.round((ate - de) / DIA)
const meiaNoite = (data) =>
  new Date(data.getFullYear(), data.getMonth(), data.getDate())

export function gerarRelatorio({
  sprints,
  cartoes,
  membros,
  hoje = new Date(),
}) {
  const diaDeHoje = meiaNoite(hoje)
  const feita = (cartao) => cartao.coluna === 'feito'
  const atrasada = (cartao) =>
    !feita(cartao) && diaDe(cartao.prazo) && diaDe(cartao.prazo) < diaDeHoje
  const contar = (lista) => {
    const total = lista.length
    const feitas = lista.filter(feita).length

    return {
      total,
      feitas,
      fazendo: lista.filter((cartao) => cartao.coluna === 'fazendo').length,
      afazer: lista.filter((cartao) => cartao.coluna === 'afazer').length,
      atrasadas: lista.filter(atrasada).length,
      porcento: total ? Math.round((feitas / total) * 100) : 0,
    }
  }
  const ordenadas = sprints
    .map((sprint) => ({
      sprint,
      de: diaDe(sprint.inicio),
      ate: diaDe(sprint.fim),
    }))
    .filter(({ de, ate }) => de && ate && ate >= de)
    .sort((a, b) => a.de - b.de)
  const daSprint = ({ de, ate }) =>
    cartoes.filter((cartao) => {
      const prazo = diaDe(cartao.prazo)

      return prazo && prazo >= de && prazo <= ate
    })

  const porSprint = ordenadas.map((item) => {
    const contas = contar(daSprint(item))
    const situacao =
      diaDeHoje < item.de
        ? 'futura'
        : diaDeHoje <= item.ate
          ? 'atual'
          : contas.total === contas.feitas
            ? 'concluida'
            : 'pendente'

    return {
      sprint: item.sprint,
      ...contas,
      situacao,
      dias: diasEntre(item.de, item.ate) + 1,
      diasRestantes:
        situacao === 'atual' ? diasEntre(diaDeHoje, item.ate) : null,
    }
  })

  const porMembro = membros
    .filter((membro) => !membro.saiu)
    .map((membro) => {
      const deles = cartoes.filter((cartao) =>
        cartao.responsaveis.includes(membro.id),
      )
      // Carga: soma dos dias das tarefas com datas (do início ao prazo)
      const dias = deles.reduce((soma, cartao) => {
        const ate = diaDe(cartao.prazo)
        const de = diaDe(cartao.inicio) ?? ate

        return ate ? soma + Math.max(1, diasEntre(de, ate) + 1) : soma
      }, 0)

      return { membro, ...contar(deles), dias }
    })

  // Burndown: das tarefas com prazo, quantas faltam a cada dia
  const comPrazo = cartoes.filter((cartao) => diaDe(cartao.prazo))
  let burndown = null

  if (comPrazo.length) {
    const inicios = [
      ...ordenadas.map(({ de }) => de),
      ...comPrazo.map((cartao) => diaDe(cartao.inicio) ?? diaDe(cartao.prazo)),
    ]
    const fins = [
      ...ordenadas.map(({ ate }) => ate),
      ...comPrazo.map((cartao) => diaDe(cartao.prazo)),
    ]
    const de = new Date(Math.min(...inicios))
    const ate = new Date(Math.max(...fins))
    const total = comPrazo.length
    const dias = Math.max(1, diasEntre(de, ate))
    // O id de cada tarefa começa pela hora em que ela foi criada (novoId)
    // (outros ids, como os de teste, contam desde o começo)
    const criadaEm = (cartao) => {
      const [antes, depois] = String(cartao.id).split('-')
      const hora = depois ? parseInt(antes, 36) : NaN

      return /^[0-9a-z]{8,9}$/.test(antes) &&
        hora > Date.UTC(2020, 0, 1) &&
        hora < Date.UTC(2100, 0, 1)
        ? meiaNoite(new Date(hora))
        : null
    }
    const feitaEm = (cartao) =>
      feita(cartao) ? meiaNoite(new Date(cartao.alteradoEm || 0)) : null
    const pontos = []
    const burnup = []

    for (let indice = 0; indice <= dias; indice += 1) {
      const dia = somarDias(de, indice)

      // Só até hoje (o futuro ainda não aconteceu)
      const feitasAte =
        dia <= diaDeHoje
          ? comPrazo.filter((cartao) => {
              const quando = feitaEm(cartao)

              return quando && quando <= dia
            }).length
          : null

      pontos.push({
        dia: textoDoDia(dia),
        ideal: Math.round((total - (total * indice) / dias) * 100) / 100,
        restantes: feitasAte === null ? null : total - feitasAte,
      })
      // Burnup: as entregas (feitas até o dia), as demandas (tarefas que já
      // existiam no dia, então o escopo pode crescer) e o planejado (uma
      // reta de zero até o escopo todo no fim)
      burnup.push({
        dia: textoDoDia(dia),
        feitas: feitasAte,
        demandas:
          dia <= diaDeHoje
            ? comPrazo.filter((cartao) => {
                const quando = criadaEm(cartao)

                return !quando || quando <= dia
              }).length
            : null,
        planejadas: Math.round(((total * indice) / dias) * 100) / 100,
      })
    }

    burndown = {
      de: textoDoDia(de),
      ate: textoDoDia(ate),
      total,
      pontos,
      burnup,
    }
  }

  return {
    ...contar(cartoes),
    semPrazo: cartoes.filter((cartao) => !diaDe(cartao.prazo)).length,
    sprintAtual: porSprint.find((item) => item.situacao === 'atual') ?? null,
    sprints: porSprint,
    membros: porMembro,
    burndown,
    atrasadasLista: cartoes
      .filter(atrasada)
      .sort((a, b) => a.prazo.localeCompare(b.prazo)),
  }
}

const curta = (texto) => {
  const data = diaDe(texto)

  return data
    ? data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
    : ''
}

const SITUACAO = {
  futura: 'a começar',
  atual: 'em andamento',
  concluida: 'concluída',
  pendente: 'terminou com pendências',
}

/** O relatório em texto, para colar no e-mail ou mandar ao professor. */
export function textoDoRelatorio(
  relatorio,
  { grupo, membroDe, hoje = new Date() },
) {
  const linhas = [
    `Relatório do grupo ${grupo} — ${hoje.toLocaleDateString('pt-BR')}`,
    '',
    `Andamento: ${relatorio.porcento}% (${relatorio.feitas} de ${relatorio.total} tarefas feitas; ${relatorio.fazendo} em andamento; ${relatorio.atrasadas} atrasadas)`,
  ]

  if (relatorio.sprintAtual) {
    linhas.push(
      `Sprint atual: ${relatorio.sprintAtual.sprint.nome} (${relatorio.sprintAtual.porcento}%, ${relatorio.sprintAtual.diasRestantes ? `faltam ${relatorio.sprintAtual.diasRestantes} dias` : 'último dia'})`,
    )
  }
  if (relatorio.sprints.length) {
    linhas.push('', 'Sprints:')
    for (const item of relatorio.sprints) {
      linhas.push(
        `- ${item.sprint.nome} (${curta(item.sprint.inicio)} a ${curta(item.sprint.fim)}): ${item.feitas}/${item.total} feitas, ${SITUACAO[item.situacao]}${item.atrasadas ? `, ${item.atrasadas} atrasadas` : ''}`,
      )
    }
  }
  linhas.push('', 'Integrantes:')
  for (const item of relatorio.membros) {
    linhas.push(
      `- ${item.membro.nome}: ${item.feitas}/${item.total} feitas, ${item.fazendo} em andamento${item.atrasadas ? `, ${item.atrasadas} atrasadas` : ''} (${item.dias} dias de trabalho)`,
    )
  }
  if (relatorio.atrasadasLista.length) {
    linhas.push('', 'Atrasadas:')
    for (const cartao of relatorio.atrasadasLista) {
      const nomes = cartao.responsaveis
        .map((id) => membroDe(id)?.nome)
        .filter(Boolean)
        .join(', ')

      linhas.push(
        `- ${cartao.titulo} (prazo ${curta(cartao.prazo)}${nomes ? `, ${nomes}` : ''})`,
      )
    }
  }

  return linhas.join('\n')
}

export { SITUACAO }

/**
 * As inclinações de uma curva suave que passa por todos os pontos sem
 * inventar morros (cúbica monótona, de Fritsch-Carlson): onde os dados
 * ficam parados, a curva também fica. `valores`: [[x, y]] com x crescente.
 */
function inclinacoes(valores) {
  const n = valores.length
  const delta = []

  for (let i = 0; i < n - 1; i += 1) {
    delta.push(
      (valores[i + 1][1] - valores[i][1]) / (valores[i + 1][0] - valores[i][0]),
    )
  }

  const m = valores.map((_, i) =>
    i === 0
      ? delta[0]
      : i === n - 1
        ? delta[n - 2]
        : delta[i - 1] * delta[i] <= 0
          ? 0
          : (delta[i - 1] + delta[i]) / 2,
  )

  for (let i = 0; i < n - 1; i += 1) {
    if (delta[i] === 0) {
      m[i] = 0
      m[i + 1] = 0
    } else {
      const a = m[i] / delta[i]
      const b = m[i + 1] / delta[i]
      const soma = a * a + b * b

      if (soma > 9) {
        const t = 3 / Math.sqrt(soma)

        m[i] = t * a * delta[i]
        m[i + 1] = t * b * delta[i]
      }
    }
  }

  return m
}

/**
 * O caminho SVG da curva suave pelos pontos (já na tela: [[x, y]]). Com um
 * ponto só, nada; com dois, uma reta.
 */
export function curvaSuave(pontosNaTela) {
  if (pontosNaTela.length < 2) return ''

  const m = inclinacoes(pontosNaTela)
  const numero = (valor) => valor.toFixed(1)
  let caminho = `M${numero(pontosNaTela[0][0])},${numero(pontosNaTela[0][1])}`

  for (let i = 0; i < pontosNaTela.length - 1; i += 1) {
    const [x0, y0] = pontosNaTela[i]
    const [x1, y1] = pontosNaTela[i + 1]
    const terco = (x1 - x0) / 3

    caminho += ` C${numero(x0 + terco)},${numero(y0 + m[i] * terco)} ${numero(
      x1 - terco,
    )},${numero(y1 - m[i + 1] * terco)} ${numero(x1)},${numero(y1)}`
  }

  return caminho
}

/**
 * O valor da curva suave em `posicao` (pode ser entre dois pontos), para a
 * bolinha de um encontro cair em cima da linha. `valores`: [[x, y]].
 */
export function valorNaCurva(valores, posicao) {
  const i = valores.findIndex(
    ([x], indice) =>
      indice < valores.length - 1 &&
      posicao <= valores[indice + 1][0] &&
      posicao >= x,
  )

  if (i === -1) return valores.find(([x]) => x === posicao)?.[1] ?? null

  const m = inclinacoes(valores)
  const [x0, y0] = valores[i]
  const [x1, y1] = valores[i + 1]
  const h = x1 - x0
  const t = (posicao - x0) / h

  return (
    (2 * t ** 3 - 3 * t ** 2 + 1) * y0 +
    (t ** 3 - 2 * t ** 2 + t) * h * m[i] +
    (-2 * t ** 3 + 3 * t ** 2) * y1 +
    (t ** 3 - t ** 2) * h * m[i + 1]
  )
}

/**
 * Os pontos por onde a curva de uma série passa, para ela fluir como uma
 * linha de tendência e não como escada: cada trecho em que o valor fica
 * parado vira um ponto só, no meio do trecho; o primeiro e o último dia
 * continuam (a linha começa e termina no valor certo, e só ali pode ter
 * um pedacinho reto, a metade do primeiro e do último trecho parado). Uma série que muda
 * todo dia fica com um ponto a cada `espaco` dias. `valores`: [[x, y]]
 * com x crescente.
 */
export function pontosDaCurva(valores, espaco = 3) {
  if (valores.length < 3) return valores

  const trechos = []

  valores.forEach(([x, y]) => {
    const ultimo = trechos.at(-1)

    if (ultimo && Math.abs(ultimo.valor - y) < 1e-9) ultimo.fim = x
    else trechos.push({ inicio: x, fim: x, valor: y })
  })

  if (trechos.length === 1) {
    return [valores[0], valores.at(-1)]
  }

  // Cada ponto sabe se marca um trecho parado (esse fica sempre) ou um dia
  // de mudança no meio de outras (esses podem ser pulados)
  const pontos = [
    { ponto: valores[0], fica: true },
    ...trechos.map(({ inicio, fim, valor }) => ({
      ponto: [(inicio + fim) / 2, valor],
      fica: fim > inicio,
    })),
    { ponto: valores.at(-1), fica: true },
  ].filter(
    ({ ponto }, indice, todos) =>
      indice === 0 || ponto[0] > todos[indice - 1].ponto[0],
  )

  // Com mudanças quase todo dia, a curva ficaria cheia de dobrinhas: entre
  // os trechos parados, ela passa só por um dia de mudança a cada `espaco`
  // dias (os dados vão sempre no mesmo sentido, então ela continua entre os
  // valores de verdade)
  const ralos = [pontos[0].ponto]

  pontos.slice(1, -1).forEach(({ ponto, fica }) => {
    if (fica || ponto[0] - ralos.at(-1)[0] >= espaco) ralos.push(ponto)
  })
  ralos.push(pontos.at(-1).ponto)

  return ralos
}

/**
 * Onde duas curvas suaves (pontos de `pontosDaCurva`) se encontram: onde
 * uma cruza a outra e onde encostam (num trecho de dias em que andam
 * juntas, no começo e no fim dele). Devolve [{ posicao, valor }], sem repetir
 * encontros a menos de `distancia` dias um do outro.
 */
export function encontrosDasCurvas(uma, outra, distancia = 1.5) {
  if (uma.length < 2 || outra.length < 2) return []

  const de = Math.max(uma[0][0], outra[0][0])
  const ate = Math.min(uma.at(-1)[0], outra.at(-1)[0])
  const passos = Math.round((ate - de) / 0.05)
  const achados = []
  const anotar = (posicao, valor) => {
    const ultimo = achados.at(-1)

    if (!ultimo || posicao - ultimo.posicao >= distancia) {
      achados.push({ posicao, valor })
    }
  }
  // Só encostar e soltar logo é um encontro só; andar juntas por uns dias
  // ganha bolinha também onde se separam
  const fimDoTrecho = (trecho) => {
    if (trecho.fim.posicao - trecho.posicao >= 2) {
      anotar(trecho.fim.posicao, trecho.fim.valor)
    }
  }
  let antes = null
  let juntas = null

  for (let i = 0; i <= passos; i += 1) {
    const posicao = passos === 0 ? de : de + ((ate - de) * i) / passos
    const valor = valorNaCurva(uma, posicao)
    const diferenca = valor - valorNaCurva(outra, posicao)
    const encosta = Math.abs(diferenca) < 0.05

    if (encosta) {
      if (!juntas) {
        juntas = { posicao, valor }
        anotar(posicao, valor)
      }
      juntas.fim = { posicao, valor }
    } else {
      if (juntas) fimDoTrecho(juntas)
      else if (antes !== null && Math.sign(diferenca) !== Math.sign(antes)) {
        anotar(posicao, valor)
      }
      juntas = null
    }

    antes = encosta ? null : diferenca
  }

  if (juntas) fimDoTrecho(juntas)

  return achados
}

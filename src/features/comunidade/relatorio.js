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
 * Onde a série `chave` encontra a `outra`: nos dias em que as duas têm o
 * mesmo valor e no meio do caminho quando uma passa por cima da outra.
 * Devolve [{ posicao (em dias, pode ser fracionada), valor }]; encontros a
 * menos de meio dia um do outro contam como um só.
 */
export function encontros(pontos, chave, outra) {
  const achados = []
  const diferenca = (ponto) => ponto[chave] - ponto[outra]
  const conhecido = (ponto) =>
    ponto && ponto[chave] !== null && ponto[outra] !== null

  pontos.forEach((ponto, indice) => {
    if (!conhecido(ponto)) return

    const aqui = diferenca(ponto)
    const seguinte = pontos[indice + 1]

    if (Math.abs(aqui) < 0.05) {
      achados.push({ posicao: indice, valor: ponto[chave] })
    } else if (conhecido(seguinte)) {
      const depois = diferenca(seguinte)

      // Trocou de lado (e não encosta no dia seguinte): cruzou no meio
      if (Math.sign(aqui) !== Math.sign(depois) && Math.abs(depois) >= 0.05) {
        const parte = aqui / (aqui - depois)

        achados.push({
          posicao: indice + parte,
          valor: ponto[chave] + parte * (seguinte[chave] - ponto[chave]),
        })
      }
    }
  })

  // Dois encontros quase no mesmo lugar (a linha só encostou) viram um
  return achados.filter(
    (achado, indice) =>
      indice === 0 || achado.posicao - achados[indice - 1].posicao >= 0.6,
  )
}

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

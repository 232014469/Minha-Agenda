/**
 * Contas do Gantt do grupo: transforma sprints e tarefas do quadro em
 * colunas de dias (0 = primeiro dia mostrado).
 *
 * Cada tarefa com prazo vira uma barra do `inicio` dela até o prazo. Sem
 * `inicio`, a barra começa no início da sprint em que o prazo cai; fora de
 * qualquer sprint, vira um marco (◆) no dia do prazo.
 */

const DIA = 86400000

/** "AAAA-MM-DD" (ou "AAAA-MM-DDTHH:MM…") para a meia-noite local. */
export function diaDe(texto) {
  const [ano, mes, dia] = String(texto ?? '')
    .slice(0, 10)
    .split('-')
    .map(Number)

  if (!ano || !mes || !dia) return null

  return new Date(ano, mes - 1, dia)
}

export function textoDoDia(data) {
  const doisDigitos = (numero) => String(numero).padStart(2, '0')

  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`
}

export function somarDias(data, dias) {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate() + dias)
}

const diasEntre = (de, ate) => Math.round((ate - de) / DIA)

/** Uma sprint nova logo depois da última (ou começando hoje), de 2 semanas. */
export function proximaSprint(sprints, hoje = new Date()) {
  const ultima = sprints
    .map((sprint) => diaDe(sprint.fim))
    .filter(Boolean)
    .sort((a, b) => b - a)[0]
  const inicio = ultima
    ? somarDias(ultima, 1)
    : new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())

  return {
    nome: `Sprint ${sprints.length + 1}`,
    inicio: textoDoDia(inicio),
    fim: textoDoDia(somarDias(inicio, 13)),
  }
}

/**
 * `membro`: só as tarefas dessa pessoa (null = o grupo todo). Devolve
 * `{ inicio, dias, hoje, meses, grupos, sprints, tarefas, semData }`, com
 * `de`/`ate` em colunas. `grupos`: cada sprint com as tarefas dela e quantas
 * estão feitas (as fora de sprint num grupo `sprint: null` no fim).
 */
export function montarGantt({
  sprints,
  cartoes,
  membro = null,
  hoje = new Date(),
}) {
  const comSprint = sprints
    .map((sprint) => ({
      sprint,
      de: diaDe(sprint.inicio),
      ate: diaDe(sprint.fim),
    }))
    .filter(({ de, ate }) => de && ate && ate >= de)
    .sort((a, b) => a.de - b.de)
  const daPessoa = cartoes.filter(
    (cartao) => !membro || cartao.responsaveis.includes(membro),
  )
  const tarefas = daPessoa
    .map((cartao) => {
      const ate = diaDe(cartao.prazo)

      if (!ate) return null

      const daSprint = comSprint.find(
        ({ de, ate: fim }) => ate >= de && ate <= fim,
      )
      let de = cartao.marco
        ? ate
        : (diaDe(cartao.inicio) ?? daSprint?.de ?? ate)

      if (de > ate) de = ate

      return {
        cartao,
        de,
        ate,
        marco:
          Boolean(cartao.marco) || (diasEntre(de, ate) === 0 && !cartao.inicio),
        sprintId: daSprint?.sprint.id ?? null,
      }
    })
    .filter(Boolean)
    .sort((a, b) => a.de - b.de || a.ate - b.ate)
  const diaDeHoje = new Date(
    hoje.getFullYear(),
    hoje.getMonth(),
    hoje.getDate(),
  )
  const pontos = [
    diaDeHoje,
    ...comSprint.flatMap(({ de, ate }) => [de, ate]),
    ...tarefas.flatMap(({ de, ate }) => [de, ate]),
  ]
  const inicio = somarDias(new Date(Math.min(...pontos)), -1)
  let fim = somarDias(new Date(Math.max(...pontos)), 2)

  if (diasEntre(inicio, fim) < 20) fim = somarDias(inicio, 20)

  const dias = diasEntre(inicio, fim) + 1
  const coluna = (data) => diasEntre(inicio, data)
  const emColunas = tarefas.map((tarefa) => ({
    ...tarefa,
    de: coluna(tarefa.de),
    ate: coluna(tarefa.ate),
  }))
  const resumo = (lista) => ({
    tarefas: lista,
    total: lista.length,
    feitas: lista.filter((tarefa) => tarefa.cartao.coluna === 'feito').length,
  })
  const semSprint = emColunas.filter((tarefa) => !tarefa.sprintId)

  // Os meses que aparecem, com as colunas de cada um
  const meses = []

  for (let indice = 0; indice < dias; indice += 1) {
    const data = somarDias(inicio, indice)
    const ultimo = meses.at(-1)

    if (ultimo?.mes === data.getMonth()) ultimo.ate = indice
    else {
      meses.push({
        mes: data.getMonth(),
        ano: data.getFullYear(),
        de: indice,
        ate: indice,
      })
    }
  }

  const sprintsEmColunas = comSprint.map(({ sprint, de, ate }) => ({
    ...sprint,
    de: coluna(de),
    ate: coluna(ate),
  }))

  return {
    inicio,
    dias,
    hoje: coluna(diaDeHoje),
    meses,
    grupos: [
      ...sprintsEmColunas.map((sprint) => ({
        sprint,
        de: sprint.de,
        ate: sprint.ate,
        ...resumo(emColunas.filter((tarefa) => tarefa.sprintId === sprint.id)),
      })),
      ...(semSprint.length
        ? [{ sprint: null, de: null, ate: null, ...resumo(semSprint) }]
        : []),
    ],
    sprints: sprintsEmColunas,
    tarefas: emColunas,
    semData: daPessoa.filter((cartao) => !diaDe(cartao.prazo)).length,
  }
}

/**
 * As tarefas que dependem (direta ou indiretamente) desta: não podem virar
 * dependência dela, senão uma esperaria a outra para sempre.
 */
export function dependentesDe(id, cartoes) {
  const achados = new Set()
  const fila = [id]

  while (fila.length) {
    const atual = fila.shift()

    for (const cartao of cartoes) {
      if (cartao.depende?.includes(atual) && !achados.has(cartao.id)) {
        achados.add(cartao.id)
        fila.push(cartao.id)
      }
    }
  }

  return achados
}

/** Tudo de que a tarefa depende, direta ou indiretamente. */
export function antecessoresDe(id, cartoes) {
  const porId = new Map(cartoes.map((cartao) => [cartao.id, cartao]))
  const achados = new Set()
  const fila = [id]

  while (fila.length) {
    for (const anterior of porId.get(fila.shift())?.depende ?? []) {
      if (!achados.has(anterior)) {
        achados.add(anterior)
        fila.push(anterior)
      }
    }
  }

  return achados
}

/**
 * Ligar pelo Gantt: `para` passa a depender de `de` (ou deixa de depender,
 * se já dependia). Não liga uma tarefa a ela mesma nem fecha um ciclo (`de`
 * já depende, mesmo que por outras, de `para`).
 * Devolve `{ resultado, depende }`, com a nova lista de `para`.
 */
export function ligarDependencia(cartoes, de, para) {
  const alvo = cartoes.find((cartao) => cartao.id === para)
  const atuais = alvo?.depende ?? []

  if (!alvo || de === para) return { resultado: 'mesma', depende: atuais }
  if (atuais.includes(de)) {
    return {
      resultado: 'desligada',
      depende: atuais.filter((id) => id !== de),
    }
  }
  if (antecessoresDe(de, cartoes).has(para)) {
    return { resultado: 'ciclo', depende: atuais }
  }

  return { resultado: 'ligada', depende: [...atuais, de] }
}

/**
 * As setas de dependência entre as tarefas mostradas: de quem vem antes para
 * quem depende. `conflito`: a tarefa começa antes da outra terminar.
 */
export function setasDoGantt(tarefas) {
  const porId = new Map(tarefas.map((tarefa) => [tarefa.cartao.id, tarefa]))

  return tarefas.flatMap((tarefa) =>
    (tarefa.cartao.depende ?? [])
      .filter((id) => porId.has(id))
      .map((id) => ({
        de: id,
        para: tarefa.cartao.id,
        conflito: tarefa.de < porId.get(id).ate,
      })),
  )
}

/**
 * O mês em semanas (de segunda a domingo) para a vista de calendário do
 * Gantt. `tarefas`: [{ cartao, de, ate, marco }] com datas. Cada semana traz
 * os 7 dias e as faixas das tarefas que passam por ela, cada uma numa linha
 * (`linha`) que não se sobrepõe às outras: `coluna` (0 a 6) e `largura` em
 * dias, e se a tarefa começa/termina dentro da semana.
 */
export function semanasDoMes(ano, mes, tarefas) {
  const primeiro = new Date(ano, mes, 1)
  const inicio = somarDias(primeiro, -((primeiro.getDay() + 6) % 7))
  const ultimo = new Date(ano, mes + 1, 0)
  const semanas = []

  for (let comeco = inicio; comeco <= ultimo; comeco = somarDias(comeco, 7)) {
    const fim = somarDias(comeco, 6)
    const dias = Array.from({ length: 7 }, (_, indice) =>
      somarDias(comeco, indice),
    )
    const linhas = []
    const faixas = tarefas
      .filter((tarefa) => tarefa.de <= fim && tarefa.ate >= comeco)
      .sort((a, b) => a.de - b.de || b.ate - a.ate)
      .map((tarefa) => {
        const de = tarefa.de < comeco ? comeco : tarefa.de
        const ate = tarefa.ate > fim ? fim : tarefa.ate
        const coluna = diasEntre(comeco, de)
        const largura = diasEntre(de, ate) + 1
        let linha = linhas.findIndex((ocupada) => ocupada < coluna)

        if (linha === -1) linha = linhas.length
        linhas[linha] = coluna + largura - 1

        return {
          tarefa,
          coluna,
          largura,
          linha,
          comeca: tarefa.de >= comeco,
          termina: tarefa.ate <= fim,
        }
      })

    semanas.push({ dias, faixas, linhas: linhas.length })
  }

  return semanas
}

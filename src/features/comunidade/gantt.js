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
 * `{ inicio, dias, hoje, sprints, tarefas, semData }`, com `de`/`ate` em
 * colunas.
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
      let de = diaDe(cartao.inicio) ?? daSprint?.de ?? ate

      if (de > ate) de = ate

      return {
        cartao,
        de,
        ate,
        marco: diasEntre(de, ate) === 0 && !cartao.inicio,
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

  const coluna = (data) => diasEntre(inicio, data)

  return {
    inicio,
    dias: diasEntre(inicio, fim) + 1,
    hoje: coluna(diaDeHoje),
    sprints: comSprint.map(({ sprint, de, ate }) => ({
      ...sprint,
      de: coluna(de),
      ate: coluna(ate),
    })),
    tarefas: tarefas.map((tarefa) => ({
      ...tarefa,
      de: coluna(tarefa.de),
      ate: coluna(tarefa.ate),
    })),
    semData: daPessoa.filter((cartao) => !diaDe(cartao.prazo)).length,
  }
}

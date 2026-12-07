import { diaDe } from './gantt'

/**
 * O Quadro organizado por sprint: cada sprint tem o seu quadro. A sprint de
 * hoje é a atual; quando ela acaba, a próxima vira a atual sozinha e a
 * antiga fica no histórico. As tarefas que não ficaram prontas passam para
 * a atual (marcadas de onde vieram), e as sem prazo também ficam na atual.
 */

const meiaNoite = (data) =>
  new Date(data.getFullYear(), data.getMonth(), data.getDate())

/**
 * As sprints em ordem, cada uma com `situacao` ('encerrada' | 'atual' |
 * 'proxima'), e `indiceAtual`: a atual ou, entre uma e outra, a próxima
 * (null se todas já acabaram).
 */
export function sprintsEmOrdem(sprints, hoje = new Date()) {
  const dia = meiaNoite(hoje)
  const lista = sprints
    .map((sprint) => ({
      sprint,
      de: diaDe(sprint.inicio),
      ate: diaDe(sprint.fim),
    }))
    .filter(({ de, ate }) => de && ate && ate >= de)
    .sort((a, b) => a.de - b.de)
    .map((item) => ({
      ...item,
      situacao:
        dia > item.ate ? 'encerrada' : dia < item.de ? 'proxima' : 'atual',
    }))
  const atual = lista.findIndex((item) => item.situacao === 'atual')
  const proxima = lista.findIndex((item) => item.situacao === 'proxima')

  return {
    lista,
    indiceAtual: atual !== -1 ? atual : proxima !== -1 ? proxima : null,
  }
}

/**
 * As tarefas do quadro de uma sprint (`indice` em `lista`; null = sem sprint
 * ativa). Devolve `[{ cartao, veioDe? }]`; `veioDe` é o nome da sprint de
 * onde uma tarefa não terminada veio.
 */
export function tarefasDoQuadro(cartoes, { lista, indiceAtual }, indice) {
  const ondeCai = (cartao) => {
    const prazo = diaDe(cartao.prazo)

    return prazo
      ? lista.findIndex(({ de, ate }) => prazo >= de && prazo <= ate)
      : -1
  }

  // Sem sprint ativa: tudo o que não terminou e o que não tem data
  if (indice === null) {
    return cartoes
      .filter((cartao) => cartao.coluna !== 'feito' || !diaDe(cartao.prazo))
      .map((cartao) => ({
        cartao,
        veioDe: lista[ondeCai(cartao)]?.sprint.nome,
      }))
  }

  const sprint = lista[indice]
  const daSprint = cartoes
    .filter((cartao) => ondeCai(cartao) === indice)
    .map((cartao) => ({ cartao }))

  if (indice !== indiceAtual) return daSprint

  // A atual também recebe as sem prazo e as que ficaram para trás
  const deFora = cartoes
    .filter((cartao) => {
      const prazo = diaDe(cartao.prazo)

      if (!prazo) return true

      return cartao.coluna !== 'feito' && prazo < sprint.de
    })
    .map((cartao) => ({
      cartao,
      veioDe: diaDe(cartao.prazo)
        ? (lista[ondeCai(cartao)]?.sprint.nome ?? 'antes das sprints')
        : undefined,
    }))

  return [...daSprint, ...deFora]
}

/** O resumo de uma sprint para o histórico. */
export function resumoDaSprint(cartoes, ordem, indice) {
  const tarefas = tarefasDoQuadro(cartoes, ordem, indice).map(
    ({ cartao }) => cartao,
  )
  const feitas = tarefas.filter((cartao) => cartao.coluna === 'feito').length

  return { total: tarefas.length, feitas, naoFeitas: tarefas.length - feitas }
}

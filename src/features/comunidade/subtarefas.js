import { apagarItem, vivos } from './grupo'

/**
 * Subtarefas: tarefas presas a uma principal (`pai`), cada uma com quem faz
 * e situação próprias (um faz a tela de login, outro as de cadastro). Só um
 * nível: uma subtarefa não tem subtarefas. Se a principal some, a
 * subtarefa volta a ser uma tarefa comum.
 */

/** O id da principal de `cartao`, se ela existe e é mesmo principal. */
export function paiDe(cartao, porId) {
  const pai = cartao.pai && porId.get(cartao.pai)

  return pai && !pai.pai && pai.id !== cartao.id ? pai.id : null
}

/**
 * As tarefas principais (e as soltas) e, para cada principal, as
 * subtarefas dela em ordem de criação: `{ principais, filhas: Map }`.
 */
export function organizarSubtarefas(cartoes) {
  const porId = new Map(cartoes.map((cartao) => [cartao.id, cartao]))
  const principais = []
  const filhas = new Map()

  for (const cartao of cartoes) {
    const pai = paiDe(cartao, porId)

    if (!pai) {
      principais.push(cartao)
      continue
    }
    if (!filhas.has(pai)) filhas.set(pai, [])
    filhas.get(pai).push(cartao)
  }
  for (const lista of filhas.values()) {
    lista.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  }

  return { principais, filhas }
}

/** Quantas subtarefas estão feitas: `{ feitas, total }`. */
export function progressoDas(subtarefas = []) {
  return {
    feitas: subtarefas.filter((cartao) => cartao.coluna === 'feito').length,
    total: subtarefas.length,
  }
}

/**
 * As tarefas que podem ser a principal de `cartao`: as principais (sem
 * `pai`), menos ela mesma. Quem já tem subtarefas não vira subtarefa.
 */
export function principaisPossiveis(cartao, cartoes) {
  if (cartao.id && cartoes.some((outro) => outro.pai === cartao.id)) return []

  const porId = new Map(cartoes.map((outro) => [outro.id, outro]))

  return cartoes.filter(
    (outro) => outro.id !== cartao.id && !paiDe(outro, porId),
  )
}

/** Apaga a tarefa e as subtarefas dela. */
export function apagarComSubtarefas(grupo, id, agora = Date.now()) {
  return vivos(grupo.cartoes)
    .filter((cartao) => cartao.pai === id)
    .reduce(
      (atual, filha) => apagarItem(atual, 'cartoes', filha.id, agora),
      apagarItem(grupo, 'cartoes', id, agora),
    )
}

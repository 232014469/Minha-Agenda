import { diaDe, somarDias, textoDoDia } from './gantt'
import { apagarItem, guardarItem, vivos } from './grupo'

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

const DIA = 86400000
const diasEntre = (a, b) => Math.round((b - a) / DIA)

/**
 * O período da principal, em "AAAA-MM-DD": `{ de, ate }` (de = o começo
 * dela, ou o próprio prazo se ela não tem começo; null se não tem prazo).
 */
export function periodoDaPrincipal(pai) {
  const ate = diaDe(pai?.prazo)

  if (!ate) return null

  const inicio = !pai.marco && diaDe(pai.inicio)

  return {
    de: textoDoDia(inicio && inicio <= ate ? inicio : ate),
    ate: textoDoDia(ate),
  }
}

/** A hora do prazo, para manter ao mudar só o dia. */
const horaDe = (prazo) => String(prazo ?? '').slice(11) || '23:59:00'

/**
 * Põe a subtarefa dentro do período da principal: se passou do fim, volta
 * (mantendo a duração, se couber); se começa antes, avança. Devolve a
 * própria subtarefa se ela já cabe (ou não tem datas).
 */
export function encaixarNoPeriodo(sub, periodo) {
  const fim = diaDe(sub.prazo)

  if (!periodo || !fim) return sub

  const limiteDe = diaDe(periodo.de)
  const limiteAte = diaDe(periodo.ate)
  let ate = fim
  let de = diaDe(sub.inicio) ?? null
  const duracao = de ? Math.max(0, diasEntre(de, ate)) : 0

  if (ate > limiteAte) {
    ate = limiteAte
    if (de) de = somarDias(ate, -duracao)
  }
  if (de && de < limiteDe) {
    de = limiteDe
    if (ate < de)
      ate = somarDias(de, Math.min(duracao, diasEntre(de, limiteAte)))
  }
  if (ate < limiteDe) ate = de ?? limiteDe

  const inicio = de ? textoDoDia(de) : (sub.inicio ?? '')
  const prazo = `${textoDoDia(ate)}T${horaDe(sub.prazo)}`

  return inicio === (sub.inicio ?? '') && prazo === sub.prazo
    ? sub
    : { ...sub, inicio, prazo }
}

/** A subtarefa andando `dias` dias (para acompanhar a principal). */
export function moverDias(sub, dias) {
  const fim = diaDe(sub.prazo)

  if (!dias || !fim) return sub

  const inicio = diaDe(sub.inicio)

  return {
    ...sub,
    ...(inicio && { inicio: textoDoDia(somarDias(inicio, dias)) }),
    prazo: `${textoDoDia(somarDias(fim, dias))}T${horaDe(sub.prazo)}`,
  }
}

/**
 * Depois que a principal mudou de `antes` para `depois`: se ela andou
 * inteira (começo e fim com o mesmo deslocamento), as subtarefas andam
 * junto; depois, todas são encaixadas no período novo.
 */
export function acompanharPrincipal(grupo, antes, depois, agora = Date.now()) {
  const velho = periodoDaPrincipal(antes)
  const novo = periodoDaPrincipal(depois)

  if (!novo) return grupo

  const andouDe = velho ? diasEntre(diaDe(velho.de), diaDe(novo.de)) : 0
  const andouAte = velho ? diasEntre(diaDe(velho.ate), diaDe(novo.ate)) : 0
  const andou = andouDe === andouAte ? andouAte : 0
  let atual = grupo

  for (const sub of vivos(grupo.cartoes).filter(
    (cartao) => cartao.pai === depois.id,
  )) {
    const ajustada = encaixarNoPeriodo(moverDias(sub, andou), novo)

    if (ajustada !== sub) atual = guardarItem(atual, 'cartoes', ajustada, agora)
  }

  return atual
}

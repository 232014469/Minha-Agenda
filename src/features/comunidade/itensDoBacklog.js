import { diaDe } from './gantt'
import { PRIORIDADES, secoesDoBacklog, vivos } from './grupo'
import { resumoDaSprint, sprintsEmOrdem } from './sprintsDoQuadro'

/**
 * Os itens do Backlog: o que o projeto precisa entregar, por prioridade.
 * Um item vira tarefa no Quadro (e no Gantt) ao ir para uma sprint; a
 * tarefa guarda de qual item saiu (`item`), e o item mostra o andamento
 * dela.
 */

const posicaoDa = (prioridade) =>
  PRIORIDADES.findIndex((opcao) => opcao.id === prioridade)

/** Os itens na fila: por prioridade e, dentro dela, na ordem combinada. */
export function itensEmOrdem(itens) {
  return vivos(itens).sort(
    (a, b) =>
      posicaoDa(a.prioridade) - posicaoDa(b.prioridade) ||
      a.ordem - b.ordem ||
      (a.id < b.id ? -1 : 1),
  )
}

/** A ordem de um item novo: o último da prioridade dele. */
export function ordemNoFim(itens, prioridade) {
  return (
    Math.max(
      0,
      ...vivos(itens)
        .filter((item) => item.prioridade === prioridade)
        .map((item) => item.ordem),
    ) + 1
  )
}

/**
 * Sobe (-1) ou desce (+1) o item dentro da prioridade dele. Devolve os
 * itens que mudaram (os dois que trocaram de lugar), ou [] se não dá.
 */
export function moverNaFila(itens, id, direcao) {
  const fila = itensEmOrdem(itens)
  const indice = fila.findIndex((item) => item.id === id)
  const vizinho = fila[indice + direcao]

  if (
    indice < 0 ||
    !vizinho ||
    vizinho.prioridade !== fila[indice].prioridade
  ) {
    return []
  }

  const item = fila[indice]
  // Ordens iguais (itens antigos): abre espaço antes de trocar
  const [a, b] =
    item.ordem === vizinho.ordem
      ? [vizinho.ordem + direcao, vizinho.ordem]
      : [vizinho.ordem, item.ordem]

  return [
    { ...item, ordem: a },
    { ...vizinho, ordem: b },
  ]
}

/**
 * Como o item está: 'backlog' (ainda não foi para nenhuma sprint),
 * 'andamento' (tem tarefa no Quadro; com a sprint e a coluna) ou 'feito'
 * (todas as tarefas dele feitas).
 */
export function situacaoDoItem(item, cartoes, sprints, hoje = new Date()) {
  const tarefas = vivos(cartoes).filter((cartao) => cartao.item === item.id)

  if (!tarefas.length) return { tipo: 'backlog', tarefas }
  if (tarefas.every((cartao) => cartao.coluna === 'feito')) {
    return { tipo: 'feito', tarefas }
  }

  const abertas = tarefas.filter((cartao) => cartao.coluna !== 'feito')
  const fazendo = abertas.some((cartao) => cartao.coluna === 'fazendo')
  const prazo = abertas
    .map((cartao) => diaDe(cartao.prazo))
    .filter(Boolean)
    .sort((a, b) => a - b)[0]
  const { lista } = sprintsEmOrdem(sprints, hoje)
  const daSprint = prazo
    ? lista.find(({ de, ate }) => prazo >= de && prazo <= ate)
    : null

  return {
    tipo: 'andamento',
    tarefas,
    coluna: fazendo ? 'Fazendo' : 'A fazer',
    sprint: daSprint?.sprint ?? null,
  }
}

/** A tarefa do Quadro que nasce do item, na sprint escolhida (ou sem). */
export function tarefaDoItem(item, { id, sprint, responsaveis, autor }) {
  return {
    id,
    titulo: item.titulo,
    ...(item.descricao && { descricao: item.descricao }),
    coluna: 'afazer',
    responsaveis,
    inicio: '',
    prazo: sprint ? `${sprint.fim}T23:59:00` : '',
    depende: [],
    item: item.id,
    autor,
  }
}

const vazio = (texto) => !texto || /^[\s….]*$/.test(texto)

/**
 * O projeto num olhar, para o topo do Backlog: o objetivo (da Visão), a
 * próxima entrega, a sprint atual com o andamento e o tamanho do backlog.
 */
export function resumoDoProjeto(grupo, hoje = new Date()) {
  const { secoes } = secoesDoBacklog(grupo.secoes ?? [])
  const visao = secoes.find((secao) => secao.id === 'padrao-visao')
  const linhaDoObjetivo = (visao?.texto ?? '')
    .split('\n')
    .find((linha) => /^\s*objetivo\s*:/i.test(linha))
  const objetivo = linhaDoObjetivo?.replace(/^\s*objetivo\s*:\s*/i, '').trim()

  const meiaNoite = new Date(
    hoje.getFullYear(),
    hoje.getMonth(),
    hoje.getDate(),
  )
  const cartoes = vivos(grupo.cartoes ?? [])
  const proxima = cartoes
    .filter((cartao) => cartao.coluna !== 'feito' && !cartao.pai)
    .map((cartao) => ({ cartao, dia: diaDe(cartao.prazo) }))
    .filter(({ dia }) => dia && dia >= meiaNoite)
    // A mais perto; no mesmo dia, um marco (entrega) vem antes
    .sort(
      (a, b) =>
        a.dia - b.dia || (b.cartao.marco ? 1 : 0) - (a.cartao.marco ? 1 : 0),
    )[0]

  const sprints = vivos(grupo.sprints ?? [])
  const ordem = sprintsEmOrdem(sprints, hoje)
  const atual =
    ordem.indiceAtual === null ? null : ordem.lista[ordem.indiceAtual]
  const principais = cartoes.filter((cartao) => !cartao.pai)
  const andamento = atual
    ? resumoDaSprint(principais, ordem, ordem.indiceAtual)
    : null

  const contagem = { backlog: 0, andamento: 0, feito: 0 }

  for (const item of vivos(grupo.itens ?? [])) {
    contagem[situacaoDoItem(item, cartoes, sprints, hoje).tipo] += 1
  }

  return {
    objetivo: vazio(objetivo) ? null : objetivo,
    proxima: proxima
      ? {
          cartao: proxima.cartao,
          dias: Math.round((proxima.dia - meiaNoite) / 86400000),
        }
      : null,
    sprint: atual
      ? {
          ...atual,
          ...andamento,
          faltam: Math.round((atual.ate - meiaNoite) / 86400000),
        }
      : null,
    itens: contagem,
  }
}

/**
 * O texto da Visão do projeto com o objetivo novo: troca a linha
 * "Objetivo: …" (ou põe uma no começo, se não tem).
 */
export function visaoComObjetivo(texto, objetivo) {
  const linhas = String(texto ?? '').split('\n')
  const indice = linhas.findIndex((linha) => /^\s*objetivo\s*:/i.test(linha))
  const nova = `Objetivo: ${objetivo.trim()}`

  if (indice >= 0) linhas[indice] = nova
  else linhas.unshift(nova)

  return linhas.join('\n').trim()
}

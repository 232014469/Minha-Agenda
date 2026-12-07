/**
 * Quem faz uma tarefa: 'um', 'varios', 'grupo' (todos os membros) ou
 * 'ninguem'. No Gantt, quem faz aparece nas bolinhas com as iniciais no fim
 * da barra (a barra em si tem uma cor só).
 */
export function quemFaz(cartao, membros) {
  const ativos = membros.filter((membro) => !membro.saiu)
  const deles = ativos.filter((membro) =>
    cartao.responsaveis.includes(membro.id),
  )

  if (!deles.length) return { tipo: 'ninguem', membros: [] }
  if (deles.length === 1) return { tipo: 'um', membros: deles }
  if (deles.length === ativos.length) return { tipo: 'grupo', membros: deles }

  return { tipo: 'varios', membros: deles }
}

/**
 * A classe e o estilo da barra: a cor da sprint (ou a do tema, fora das
 * sprints; as cores das pessoas ficam nas iniciais), listrada se estiver em
 * andamento e tracejada se não tem responsável.
 */
export function pinturaDaBarra(quem, emAndamento = false, corDaSprint = null) {
  const classes = [
    emAndamento ? 'pintura-fazendo' : '',
    quem.tipo === 'ninguem' ? 'pintura-ninguem' : 'pintura-neutra',
  ]

  return {
    className: classes.filter(Boolean).join(' '),
    style: corDaSprint ? { '--barra-cor': `var(--forte-${corDaSprint})` } : {},
  }
}

/** "Maria Clara Souza" → "MC". */
export const iniciaisDe = (nome) =>
  String(nome ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('')

export const nomesDeQuemFaz = (quem) =>
  quem.tipo === 'grupo'
    ? 'o grupo todo'
    : quem.tipo === 'ninguem'
      ? 'sem responsável'
      : quem.membros.map((membro) => membro.nome).join(', ')

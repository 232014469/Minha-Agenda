/**
 * Quem faz uma tarefa, para pintar as barras: 'um' (a cor da pessoa),
 * 'varios' (faixas com a cor de cada um), 'grupo' (todos os membros: a cor
 * do tema) ou 'ninguem'.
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

/** A classe e o estilo da barra (com listras se estiver em andamento). */
export function pinturaDaBarra(quem, emAndamento = false) {
  const classes = [emAndamento ? 'pintura-fazendo' : '']
  const style = {}

  if (quem.tipo === 'um') classes.push(`materia-cor-${quem.membros[0].cor}`)
  else if (quem.tipo === 'grupo') classes.push('pintura-grupo')
  else if (quem.tipo === 'ninguem') classes.push('pintura-ninguem')
  else {
    const parte = 100 / quem.membros.length
    const faixas = quem.membros.map(
      (membro, indice) =>
        `var(--forte-${membro.cor}) ${(indice * parte).toFixed(2)}% ${((indice + 1) * parte).toFixed(2)}%`,
    )

    classes.push('pintura-varios')
    style['--fundo-barra'] = `linear-gradient(to bottom, ${faixas.join(', ')})`
  }

  return { className: classes.filter(Boolean).join(' '), style }
}

export const nomesDeQuemFaz = (quem) =>
  quem.tipo === 'grupo'
    ? 'o grupo todo'
    : quem.tipo === 'ninguem'
      ? 'sem responsável'
      : quem.membros.map((membro) => membro.nome).join(', ')

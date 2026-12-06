/**
 * Organograma do grupo: cada membro (que não saiu) com cargo, funções e a
 * quem responde. Quem não responde a ninguém (ou a alguém que saiu) fica no
 * topo. Um "chefe" que formaria um ciclo é ignorado.
 */
export function montarOrganograma(membros, cargos) {
  const ativos = membros.filter((membro) => !membro.saiu)
  const ids = new Set(ativos.map((membro) => membro.id))
  const cargoDe = new Map(cargos.map((cargo) => [cargo.id, cargo]))
  const chefeBruto = (id) => {
    const chefe = cargoDe.get(id)?.chefe

    return chefe && chefe !== id && ids.has(chefe) ? chefe : null
  }
  // Sobe pelos chefes; se voltar para a própria pessoa, é ciclo
  const chefeDe = (id) => {
    const vistos = new Set([id])
    let atual = chefeBruto(id)

    while (atual) {
      if (atual === id) return null
      if (vistos.has(atual)) break
      vistos.add(atual)
      atual = chefeBruto(atual)
    }

    return chefeBruto(id)
  }
  const no = (membro) => ({
    membro,
    cargo: cargoDe.get(membro.id)?.cargo ?? '',
    funcoes: cargoDe.get(membro.id)?.funcoes ?? [],
    chefe: chefeDe(membro.id),
  })
  const nos = ativos.map(no)
  // Quem tem cargo vem antes; depois, pela entrada no grupo
  const ordem = (a, b) =>
    Boolean(b.cargo) - Boolean(a.cargo) || a.membro.em - b.membro.em
  const filhosDe = (id) =>
    nos
      .filter((outro) => outro.chefe === id)
      .sort(ordem)
      .map((filho) => ({ ...filho, filhos: filhosDe(filho.membro.id) }))

  return filhosDe(null)
}

/** Quem não pode ser chefe de `id`: ele mesmo e quem já responde a ele. */
export function subordinadosDe(id, cargos) {
  const achados = new Set([id])
  const fila = [id]

  while (fila.length) {
    const atual = fila.shift()

    for (const cargo of cargos) {
      if (cargo.chefe === atual && !achados.has(cargo.id)) {
        achados.add(cargo.id)
        fila.push(cargo.id)
      }
    }
  }

  return achados
}

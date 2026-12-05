const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

/**
 * Qual matéria já cadastrada no semestre é a mesma turma do SIGAA: pelo
 * código ou pelo nome (inteiro ou o começo dele, que o PDF às vezes corta).
 */
export function materiaDaTurma(materias, turma, periodo) {
  const doPeriodo = materias.filter((materia) => materia.periodo === periodo)
  const nome = normalizar(turma.nome)

  return (
    doPeriodo.find((materia) => materia.codigo === turma.codigo) ??
    doPeriodo.find((materia) => {
      const outro = normalizar(materia.nome)

      return outro === nome || outro.startsWith(nome) || nome.startsWith(outro)
    }) ??
    null
  )
}

/** O que a turma traz para a matéria (horários, sala, professor, código e carga). */
export function camposDaTurma(turma) {
  return {
    codigo: turma.codigo,
    turma: turma.turma,
    local: turma.local,
    codigoHorario: turma.codigoHorario,
    horarios: turma.horarios,
    ...(turma.professor && { professor: turma.professor }),
    ...(turma.cargaHoraria && { cargaHoraria: turma.cargaHoraria }),
  }
}

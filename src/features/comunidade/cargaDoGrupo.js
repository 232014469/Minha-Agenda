import { diaDe } from './gantt'
import { vivos } from './grupo'

/**
 * Quanto cada um já tem para fazer, para dividir de forma justa ao escolher
 * quem faz uma tarefa: as tarefas abertas (não feitas) de cada pessoa no
 * período (a sprint da tarefa) ou, sem período, todas as abertas.
 * Devolve `Map(id → abertas)`.
 */
export function cargaPorMembro(cartoes, membros, periodo = null) {
  const de = periodo ? diaDe(periodo.inicio) : null
  const ate = periodo ? diaDe(periodo.fim) : null
  const abertas = vivos(cartoes).filter((cartao) => {
    if (cartao.coluna === 'feito') return false
    if (!periodo) return true

    const prazo = diaDe(cartao.prazo)

    return prazo && prazo >= de && prazo <= ate
  })

  return new Map(
    membros.map((membro) => [
      membro.id,
      abertas.filter((cartao) => cartao.responsaveis.includes(membro.id))
        .length,
    ]),
  )
}

/** A sprint em que cai um prazo ("AAAA-MM-DD…"), ou null. */
export function sprintDoPrazo(sprints, prazo) {
  const dia = diaDe(prazo)

  if (!dia) return null

  return (
    vivos(sprints).find(
      (sprint) => diaDe(sprint.inicio) <= dia && dia <= diaDe(sprint.fim),
    ) ?? null
  )
}

/**
 * Para pintar a carga: 'pesada' para quem tem mais (se a diferença para
 * quem tem menos for de 2 ou mais), 'leve' para quem tem menos.
 */
export function nivelDaCarga(carga, id) {
  const valores = [...carga.values()]
  const maior = Math.max(...valores)
  const menor = Math.min(...valores)
  const deste = carga.get(id) ?? 0

  if (maior - menor < 2) return ''
  if (deste === maior) return 'pesada'
  if (deste === menor) return 'leve'

  return ''
}

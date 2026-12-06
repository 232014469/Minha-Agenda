import { describe, expect, it } from 'vitest'
import { avisosParaAgora } from './lembretes'

const materias = [
  { id: 1, nome: 'Cálculo 2', cargaHoraria: 60, faltas: 14 },
  {
    id: 2,
    nome: 'Física 1',
    cargaHoraria: 60,
    faltas: 0,
    finalizada: { em: 1 },
  },
]
const tarefa = (id, prazo, extra = {}) => ({
  id,
  materiaId: 1,
  titulo: `Tarefa ${id}`,
  tipo: 'Entrega de trabalho',
  prazo,
  status: 'A_FAZER',
  ...extra,
})

describe('lembretes', () => {
  it('avisa entrega hoje, daqui a pouco, prova amanhã e faltas', () => {
    const agora = new Date(2026, 11, 9, 14, 0)
    const avisos = avisosParaAgora({
      tarefas: [
        tarefa(1, '2026-12-09T23:59:00'),
        tarefa(2, '2026-12-09T16:00:00'),
        tarefa(3, '2026-12-10T10:00:00', { tipo: 'Prova' }),
        tarefa(4, '2026-12-09T23:59:00', { status: 'CONCLUIDA' }),
        tarefa(5, '2026-12-09T23:59:00', { materiaId: 2 }),
      ],
      materias,
      agora,
    })

    expect(avisos.map((aviso) => aviso.id)).toEqual([
      'hoje-1-2026-12-9',
      'perto-2',
      'vespera-3',
    ])
  })

  it('não repete o que já saiu e avisa das faltas', () => {
    const avisos = avisosParaAgora({
      tarefas: [],
      materias,
      agora: new Date(2026, 11, 9, 14, 0),
      enviados: new Set(),
    })

    expect(avisos.map((aviso) => aviso.id)).toEqual(['faltas-1-14'])
    expect(
      avisosParaAgora({
        tarefas: [],
        materias,
        agora: new Date(2026, 11, 9, 14, 0),
        enviados: new Set(['faltas-1-14']),
      }),
    ).toEqual([])
  })
})

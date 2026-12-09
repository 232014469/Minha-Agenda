import { describe, expect, it } from 'vitest'
import { entregasAbertas, MUITAS_ENTREGAS } from './agendaUtils'

describe('dia cheio de entregas', () => {
  it('conta só as abertas, somando as tarefas dos grupos', () => {
    const itens = [
      { status: 'A_FAZER' },
      { status: 'EM_ANDAMENTO' },
      { status: 'CONCLUIDA' },
      { status: 'NAO_REALIZADA' },
    ]

    expect(entregasAbertas(itens)).toBe(2)
    expect(entregasAbertas(itens, [{ id: 'g1' }])).toBe(3)
    expect(entregasAbertas(itens, [{ id: 'g1' }]) >= MUITAS_ENTREGAS).toBe(true)
  })
})

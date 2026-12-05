import { describe, expect, it } from 'vitest'
import { entregasPorSemana } from './entregasPorSemana'

const item = (prazo, status = 'A_FAZER') => ({ prazo, status })

describe('entregas por semana do semestre', () => {
  it('vai da semana do primeiro prazo à do último, sem pular semana vazia', () => {
    const agora = new Date(2026, 11, 9, 12)
    const semanas = entregasPorSemana(
      [
        item('2026-11-18T23:59:00', 'CONCLUIDA'),
        item('2026-11-19T23:59:00', 'NAO_REALIZADA'),
        item('2026-12-08T23:59:00'),
        item('2026-12-10T23:59:00'),
      ],
      agora,
    )

    // Semanas que começam em 16/11, 23/11, 30/11 e 07/12
    expect(semanas.map((semana) => semana.rotulo)).toEqual([
      '16/11',
      '23/11',
      '30/11',
      '07/12',
    ])
    expect(semanas[0]).toMatchObject({ concluidas: 1, atrasadas: 1, total: 2 })
    expect(semanas[1].total).toBe(0)
    expect(semanas[3]).toMatchObject({
      atrasadas: 1,
      pendentes: 1,
      total: 2,
      atual: true,
    })
  })

  it('sem entregas, não há semanas', () => {
    expect(entregasPorSemana([])).toEqual([])
  })
})

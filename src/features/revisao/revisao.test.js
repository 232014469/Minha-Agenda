import { describe, expect, it } from 'vitest'
import { formatarMinutos, planejarRevisoes } from './revisao'

const materias = [
  { id: 1, nome: 'Cálculo 2', cor: 'azul' },
  { id: 2, nome: 'Física 1', cor: 'rosa' },
]
const prova = (id, materiaId, prazo, extra = {}) => ({
  id,
  materiaId,
  titulo: `Prova ${id}`,
  tipo: 'Prova',
  prazo,
  status: 'A_FAZER',
  ...extra,
})
// Sexta, 04/12/2026, de manhã
const AGORA = new Date(2026, 11, 4, 9)

describe('plano de revisão', () => {
  it('reparte o tempo de cada dia nos dias antes da prova', () => {
    const { sessoes, apertos } = planejarRevisoes({
      tarefas: [prova(1, 1, '2026-12-10T10:00:00')],
      materias,
      agora: AGORA,
      minutosPorDia: 60,
      diasAntes: 3,
    })

    // 07, 08 e 09/12, 60 min cada
    expect(sessoes.map((sessao) => [sessao.chave, sessao.minutos])).toEqual([
      ['2026-12-07', 60],
      ['2026-12-08', 60],
      ['2026-12-09', 60],
    ])
    expect(apertos).toEqual([])
  })

  it('divide os dias entre provas próximas e avisa do aperto', () => {
    const { sessoes, apertos } = planejarRevisoes({
      tarefas: [
        prova(1, 1, '2026-12-09T10:00:00'),
        prova(2, 2, '2026-12-10T10:00:00'),
        prova(3, 1, '2026-12-01T10:00:00'),
        prova(4, 2, '2026-12-11T10:00:00', { status: 'CONCLUIDA' }),
      ],
      materias,
      agora: AGORA,
      minutosPorDia: 60,
      diasAntes: 3,
    })

    const dia8 = sessoes.filter((sessao) => sessao.chave === '2026-12-08')

    expect(dia8.map((sessao) => sessao.minutos)).toEqual([30, 30])
    expect(sessoes.some((sessao) => sessao.prova.id === 3)).toBe(false)
    expect(sessoes.some((sessao) => sessao.prova.id === 4)).toBe(false)
    expect(apertos.map((aperto) => aperto.prova.id)).toEqual([1, 2])
  })

  it('escreve o tempo do jeito curto', () => {
    expect(formatarMinutos(45)).toBe('45 min')
    expect(formatarMinutos(60)).toBe('1 h')
    expect(formatarMinutos(90)).toBe('1 h 30')
  })
})

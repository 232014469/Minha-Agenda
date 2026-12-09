import { describe, expect, it } from 'vitest'
import { balancoDoDia, entregasAbertas, MUITAS_ENTREGAS } from './agendaUtils'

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

describe('como foi o dia', () => {
  const ontem = '2026-12-08'
  const hoje = '2026-12-09'
  const feita = { status: 'CONCLUIDA' }
  const aberta = { status: 'A_FAZER' }
  const balanco = (itens, dia = ontem, grupos = []) =>
    balancoDoDia(itens, grupos, dia, hoje)

  it('✓ quando entregou tudo, carinha triste se faltou e brava se fez menos da metade', () => {
    expect(balanco([feita, feita])).toBe('tudo')
    expect(balanco([feita, feita, aberta])).toBe('faltou')
    expect(balanco([feita, aberta])).toBe('faltou')
    expect(balanco([feita, aberta, aberta])).toBe('bravo')
    // Tarefa de grupo que veio é uma que ainda não foi feita
    expect(balanco([feita], ontem, [{ id: 'g' }])).toBe('faltou')
  })

  it('dia sem entregas ou que ainda não acabou não ganha carinha', () => {
    expect(balanco([])).toBeNull()
    expect(balanco([aberta], '2026-12-10')).toBeNull()
    expect(balanco([aberta], hoje)).toBeNull()
    // Hoje, se já entregou tudo, já ganha o ✓
    expect(balanco([feita], hoje)).toBe('tudo')
  })
})

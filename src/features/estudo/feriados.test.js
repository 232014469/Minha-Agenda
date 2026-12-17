import { describe, expect, it } from 'vitest'
import { ehFimDeSemana, feriadoDe, pascoa } from './feriados'

describe('feriados e fins de semana', () => {
  it('calcula a Páscoa e os feriados que dependem dela', () => {
    expect(pascoa(2027).toDateString()).toBe(
      new Date(2027, 2, 28).toDateString(),
    )
    expect(feriadoDe('2027-02-08')).toEqual({
      nome: 'Carnaval',
      facultativo: true,
    })
    expect(feriadoDe('2027-02-09')).toEqual({
      nome: 'Carnaval',
      facultativo: true,
    })
    expect(feriadoDe('2027-03-26')).toEqual({
      nome: 'Sexta-feira Santa',
      facultativo: false,
    })
    expect(feriadoDe('2027-05-27')).toEqual({
      nome: 'Corpus Christi',
      facultativo: true,
    })
  })

  it('os fixos valem todo ano; dia comum não é feriado', () => {
    expect(feriadoDe('2026-12-25')?.nome).toBe('Natal')
    expect(feriadoDe('2030-11-20')?.nome).toBe('Dia da Consciência Negra')
    expect(feriadoDe('2026-12-16')).toBeNull()
  })

  it('sábado e domingo são fim de semana', () => {
    expect(
      ['2026-12-19', '2026-12-20', '2026-12-21'].map(ehFimDeSemana),
    ).toEqual([true, true, false])
  })
})

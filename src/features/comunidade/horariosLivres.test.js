import { describe, expect, it } from 'vitest'
import { mapaDoGrupo, melhoresHorarios } from './horariosLivres'

const membros = [
  { id: 'ana' },
  { id: 'bia' },
  { id: 'caio' },
  { id: 'duda', saiu: true },
]
const horas = (dia, de, ate) =>
  Array.from({ length: ate - de }, (_, indice) => `${dia}-${de + indice}`)

describe('disponibilidade do grupo', () => {
  const mapa = mapaDoGrupo(
    [
      { id: 'ana', horas: [...horas(2, 14, 18), ...horas(0, 8, 10)] },
      { id: 'bia', horas: [...horas(2, 15, 18), ...horas(0, 8, 9)] },
      { id: 'caio', horas: horas(2, 16, 20) },
      { id: 'duda', horas: horas(2, 14, 18) },
    ],
    membros,
  )

  it('conta quem está livre em cada hora (sem quem saiu)', () => {
    expect(mapa.preencheram).toEqual(['ana', 'bia', 'caio'])
    expect(mapa.porHora.get('2-16')).toEqual(['ana', 'bia', 'caio'])
    expect(mapa.porHora.get('2-14')).toEqual(['ana'])
  })

  it('acha os melhores horários para reunião e para atividade', () => {
    expect(melhoresHorarios(mapa).map((item) => item.texto)).toEqual([
      'quarta, 16h–18h',
      'segunda, 8h–9h',
    ])
    expect(
      melhoresHorarios(mapa, { duracao: 2 }).map((item) => [
        item.texto,
        item.pessoas.length,
      ]),
    ).toEqual([['quarta, 16h–18h', 3]])
  })
})

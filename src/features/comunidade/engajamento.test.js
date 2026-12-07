import { describe, expect, it } from 'vitest'
import { engajamentoDe } from './engajamento'
import { lideresDo } from './grupo'

const hoje = new Date(2026, 11, 10)
const em = (dia, hora = 12) => new Date(2026, 11, dia, hora).getTime()
const grupo = {
  membros: [
    { id: 'ana', nome: 'Ana', em: 1 },
    { id: 'bia', nome: 'Bia', em: 2 },
    { id: 'caio', nome: 'Caio', em: 3, saiu: true },
  ],
  cargos: [],
  cartoes: [
    {
      id: 'c1',
      responsaveis: ['bia'],
      coluna: 'feito',
      prazo: '2026-12-05T23:59:00',
      alteradoEm: em(5, 20),
      autor: 'ana',
    },
    {
      id: 'c2',
      responsaveis: ['bia', 'ana'],
      coluna: 'feito',
      prazo: '2026-12-06T23:59:00',
      alteradoEm: em(8),
      autor: 'bia',
    },
    {
      id: 'c3',
      responsaveis: ['bia'],
      coluna: 'fazendo',
      prazo: '2026-12-08T23:59:00',
      alteradoEm: em(7),
      autor: 'bia',
    },
  ],
  recados: [{ id: 'r1', autor: 'bia', alteradoEm: em(9) }],
  respostas: [],
  secoes: [],
  disponibilidade: [{ id: 'bia', horas: ['0-8', '0-9'], alteradoEm: em(4) }],
}

describe('líderes e engajamento', () => {
  it('sem ninguém marcado, quem está há mais tempo é o líder', () => {
    expect(lideresDo(grupo)).toEqual(['ana'])
    expect(
      lideresDo({
        ...grupo,
        cargos: [
          { id: 'bia', lider: true },
          { id: 'caio', lider: true },
        ],
      }),
    ).toEqual(['bia'])
  })

  it('conta tarefas, prazo, atrasos e participação', () => {
    expect(engajamentoDe('bia', grupo, hoje)).toEqual({
      tarefas: 3,
      feitas: 2,
      fazendo: 1,
      atrasadas: 1,
      feitasComPrazo: 2,
      noPrazo: 1,
      criadas: 2,
      recados: 1,
      respostas: 0,
      horasLivres: 2,
      ultimaContribuicao: em(9),
    })
  })
})

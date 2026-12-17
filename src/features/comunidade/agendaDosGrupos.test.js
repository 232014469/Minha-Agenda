import { describe, expect, it } from 'vitest'
import { soDoSemestre } from './agendaDosGrupos'

const todas = [
  { id: 1, nome: 'Compiladores', periodo: '2026.2' },
  { id: 2, nome: 'Redes', periodo: '2027.1' },
]

const item = (chave, materiaId) => ({ chave, materiaId })

describe('soDoSemestre', () => {
  it('o grupo de uma matéria de outro semestre fica nele', () => {
    const itens = [
      item('a:1', '1'),
      item('b:1', '2'),
      item('c:1', null),
      item('d:1', '99'),
    ]

    // No 2027.1 só existe Redes: o grupo de Compiladores (2026.2) some;
    // o sem matéria e o de matéria apagada continuam
    expect(
      soDoSemestre(itens, [todas[1]], todas).map((cada) => cada.chave),
    ).toEqual(['b:1', 'c:1', 'd:1'])
    expect(
      soDoSemestre(itens, [todas[0]], todas).map((cada) => cada.chave),
    ).toEqual(['a:1', 'c:1', 'd:1'])
  })
})

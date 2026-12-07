import { describe, expect, it } from 'vitest'
import { carimbarAutor, guardarItem, novidadesPara } from './grupo'

const vazio = { cartoes: [], recados: [], respostas: [] }

describe('novidades da Comunidade', () => {
  it('carimba quem mudou e conta só o que outra pessoa fez nas minhas', () => {
    let grupo = vazio
    const daAna = (mudanca) => {
      grupo = carimbarAutor(grupo, mudanca(grupo), 'ana')
    }

    daAna((atual) =>
      guardarItem(
        atual,
        'cartoes',
        { id: 'c1', titulo: 'Slides', responsaveis: ['bia'] },
        10,
      ),
    )
    daAna((atual) =>
      guardarItem(
        atual,
        'cartoes',
        { id: 'c2', titulo: 'Texto', responsaveis: ['ana'] },
        11,
      ),
    )
    grupo = carimbarAutor(
      grupo,
      guardarItem(
        grupo,
        'recados',
        { id: 'r1', texto: 'Oi', autor: 'bia' },
        12,
      ),
      'bia',
    )
    daAna((atual) =>
      guardarItem(
        atual,
        'respostas',
        { id: 'a1', recado: 'r1', texto: 'Oi!', autor: 'ana' },
        13,
      ),
    )

    expect(grupo.cartoes.map((cartao) => cartao.alteradoPor)).toEqual([
      'ana',
      'ana',
    ])
    // Bia: a tarefa que a Ana deu para ela e a resposta ao recado dela
    expect(novidadesPara(grupo, 'bia', 0)).toBe(2)
    expect(novidadesPara(grupo, 'bia', 12)).toBe(1)
    // Ana: nada (tudo foi ela)
    expect(novidadesPara(grupo, 'ana', 0)).toBe(0)
  })
})

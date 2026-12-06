import { describe, expect, it } from 'vitest'
import {
  SEM_EQUIVALENCIA,
  disciplinaDaMateria,
  vinculoDaMateria,
  rotuloDaSituacao,
  situacaoDaMateria,
} from './finalizar'
import { DISCIPLINAS } from './dadosFluxograma'

const obrigatoria = DISCIPLINAS.find((disciplina) => disciplina.codigo)

describe('finalizar matéria', () => {
  it('vai de cursando para cursada, com ou sem a menção', () => {
    const materia = { id: 1, nome: 'Cálculo 1' }

    expect(situacaoDaMateria(materia)).toBe('cursando')
    expect(
      situacaoDaMateria({ ...materia, finalizada: { em: 1, mencao: null } }),
    ).toBe('aguardando')
    expect(
      situacaoDaMateria({ ...materia, finalizada: { em: 1, mencao: 'MS' } }),
    ).toBe('aprovada')
    expect(
      situacaoDaMateria({ ...materia, finalizada: { em: 1, mencao: 'MI' } }),
    ).toBe('reprovada')
    expect(
      rotuloDaSituacao({ ...materia, finalizada: { em: 1, mencao: null } }),
    ).toBe('Cursada · aguardando menção')
  })

  it('acha a disciplina do fluxograma pelo código ou pelo nome', () => {
    expect(disciplinaDaMateria({ codigo: obrigatoria.codigo })?.id).toBe(
      obrigatoria.id,
    )
    expect(
      disciplinaDaMateria({ nome: obrigatoria.nome.toUpperCase() })?.id,
    ).toBe(obrigatoria.id)
    expect(disciplinaDaMateria({ nome: 'Matéria inventada' })).toBeNull()
  })

  it('Teoria dos Números 1 vale como Matemática Discreta 2', () => {
    const tn = { nome: 'TEORIA DOS NÚMEROS 1' }

    expect(vinculoDaMateria(tn)).toMatchObject({
      disciplina: { id: 'FGA0108' },
      equivalencia: true,
    })
    expect(disciplinaDaMateria({ codigo: 'MAT0038', nome: 'TN' })?.id).toBe(
      'FGA0108',
    )
    // Escolhida à mão: outra disciplina, ou nenhuma
    expect(disciplinaDaMateria({ ...tn, equivaleA: obrigatoria.id })?.id).toBe(
      obrigatoria.id,
    )
    expect(
      disciplinaDaMateria({ ...tn, equivaleA: SEM_EQUIVALENCIA }),
    ).toBeNull()
  })
})

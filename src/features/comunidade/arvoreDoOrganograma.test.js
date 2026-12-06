import { describe, expect, it } from 'vitest'
import { montarOrganograma, subordinadosDe } from './arvoreDoOrganograma'

const membros = [
  { id: 'ana', nome: 'Ana', cor: 'lilas', em: 1 },
  { id: 'bia', nome: 'Bia', cor: 'azul', em: 2 },
  { id: 'caio', nome: 'Caio', cor: 'verde', em: 3 },
  { id: 'duda', nome: 'Duda', cor: 'rosa', em: 4, saiu: true },
]
const nomes = (nos) =>
  nos.map((no) => [no.membro.nome, no.cargo, nomes(no.filhos)])

describe('organograma do grupo', () => {
  it('monta a árvore pelos chefes', () => {
    const arvore = montarOrganograma(membros, [
      { id: 'ana', cargo: 'Scrum Master', funcoes: [], chefe: '' },
      { id: 'bia', cargo: 'Dev', funcoes: ['Front'], chefe: 'ana' },
      { id: 'caio', cargo: '', funcoes: [], chefe: 'duda' },
    ])

    expect(nomes(arvore)).toEqual([
      ['Ana', 'Scrum Master', [['Bia', 'Dev', []]]],
      ['Caio', '', []],
    ])
  })

  it('ignora ciclos e diz quem não pode ser chefe', () => {
    const cargos = [
      { id: 'ana', chefe: 'bia' },
      { id: 'bia', chefe: 'ana' },
      { id: 'caio', chefe: 'bia' },
    ]

    expect(nomes(montarOrganograma(membros, cargos))).toEqual([
      ['Ana', '', []],
      ['Bia', '', [['Caio', '', []]]],
    ])
    expect([...subordinadosDe('ana', [{ id: 'bia', chefe: 'ana' }])]).toEqual([
      'ana',
      'bia',
    ])
  })
})

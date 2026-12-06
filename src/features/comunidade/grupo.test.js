import { describe, expect, it } from 'vitest'
import {
  apagarItem,
  criarGrupo,
  entrarNoGrupo,
  formatarCodigo,
  gerarCodigo,
  guardarItem,
  lerCodigo,
  mandarMensagem,
  mesclarGrupos,
  secoesDoBacklog,
  vivos,
} from './grupo'

const ana = { id: 'ana', nome: 'Ana', cor: 'lilas' }

describe('grupos da Comunidade', () => {
  it('gera e lê o código de entrada', () => {
    const codigo = gerarCodigo()

    expect(codigo).toMatch(/^GRUP(-[A-HJ-NP-Z2-9]{4}){5}$/)
    expect(formatarCodigo(lerCodigo(codigo.toLowerCase()))).toBe(codigo)
    expect(lerCodigo('GRUP-1234')).toBeNull()
  })

  it('quem entra ganha uma cor livre', () => {
    let grupo = criarGrupo('Projeto', ana, 1)

    grupo = entrarNoGrupo(grupo, { id: 'bia', nome: 'Bia' }, 2)
    expect(grupo.membros.map((membro) => [membro.nome, membro.cor])).toEqual([
      ['Ana', 'lilas'],
      ['Bia', 'azul'],
    ])
  })

  it('junta as mudanças de dois membros ao mesmo tempo', () => {
    const base = criarGrupo('Projeto', ana, 1)
    const daAna = guardarItem(
      base,
      'cartoes',
      { id: 'c1', titulo: 'Slides', coluna: 'afazer', responsaveis: ['ana'] },
      10,
    )
    let daBia = entrarNoGrupo(base, { id: 'bia', nome: 'Bia' }, 5)

    daBia = guardarItem(
      daBia,
      'cartoes',
      { id: 'c1', titulo: 'Slides', coluna: 'feito', responsaveis: ['ana'] },
      20,
    )
    daBia = mandarMensagem(daBia, 'bia', 'Terminei!', 21)

    const juntos = mesclarGrupos(daAna, daBia)

    expect(juntos.membros).toHaveLength(2)
    expect(juntos.cartoes[0].coluna).toBe('feito')
    expect(juntos.mensagens.map((mensagem) => mensagem.texto)).toEqual([
      'Terminei!',
    ])
  })

  it('o que um apagou some para todos', () => {
    const base = guardarItem(
      criarGrupo('Projeto', ana, 1),
      'recados',
      { id: 'r1', texto: 'Reunião sexta' },
      2,
    )
    const apagado = apagarItem(base, 'recados', 'r1', 3)

    expect(vivos(mesclarGrupos(base, apagado).recados)).toEqual([])
  })

  it('o Backlog anda com o grupo e cada seção vale a edição mais recente', () => {
    const base = criarGrupo('Projeto', ana, 1)
    const daAna = guardarItem(
      base,
      'secoes',
      { id: 's1', titulo: 'Regras', texto: 'Entregar até sexta', ordem: 1 },
      10,
    )
    const daBia = guardarItem(
      daAna,
      'secoes',
      { id: 's1', titulo: 'Regras', texto: 'Entregar até quinta', ordem: 1 },
      20,
    )

    expect(mesclarGrupos(daAna, daBia).secoes[0].texto).toBe(
      'Entregar até quinta',
    )
    expect(
      mesclarGrupos(daAna, { ...daAna, secoes: undefined }).secoes,
    ).toHaveLength(1)
  })

  it('respostas de duas pessoas ao mesmo recado ficam as duas', () => {
    const base = guardarItem(
      criarGrupo('Projeto', ana, 1),
      'recados',
      { id: 'r1', texto: 'Reunião?', autor: 'ana', fixado: false },
      2,
    )
    const daAna = guardarItem(
      base,
      'respostas',
      { id: 'a1', recado: 'r1', texto: 'Quinta', autor: 'ana' },
      3,
    )
    const daBia = guardarItem(
      base,
      'respostas',
      { id: 'b1', recado: 'r1', texto: 'Pode ser', autor: 'bia' },
      4,
    )

    expect(
      mesclarGrupos(daAna, daBia).respostas.map((resposta) => resposta.texto),
    ).toEqual(['Quinta', 'Pode ser'])
  })

  it('o Backlog já vem com o modelo, e o que o grupo muda vale', () => {
    const titulos = (secoes) =>
      secoesDoBacklog(secoes).secoes.map((secao) => secao.titulo)

    expect(titulos([])).toEqual([
      'Visão do projeto',
      'Escopo',
      'Itens do backlog (por prioridade)',
      'Como nos organizamos',
      'Definição de pronto',
      'Regras do grupo',
    ])

    const mudado = secoesDoBacklog([
      { id: 'padrao-escopo', titulo: 'Escopo', texto: 'App', ordem: 2 },
      { id: 'padrao-pronto', apagado: true, ordem: 5 },
      { id: 'x', titulo: 'O que é o projeto', texto: 'Antigo', ordem: 1 },
    ])

    expect(
      mudado.secoes.map((secao) => [secao.titulo, Boolean(secao.modelo)]),
    ).toEqual([
      ['O que é o projeto', false],
      ['Escopo', false],
      ['Itens do backlog (por prioridade)', true],
      ['Como nos organizamos', true],
      ['Regras do grupo', true],
    ])
    expect(mudado.apagadasDoModelo.map((secao) => secao.id)).toEqual([
      'padrao-pronto',
    ])
  })
})

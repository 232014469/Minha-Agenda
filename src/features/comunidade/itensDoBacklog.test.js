import { describe, expect, it } from 'vitest'
import { GRUPO_VAZIO, validarGrupo } from './grupo'
import {
  itensEmOrdem,
  moverNaFila,
  ordemNoFim,
  resumoDoProjeto,
  situacaoDoItem,
  tarefaDoItem,
  visaoComObjetivo,
} from './itensDoBacklog'

const hoje = new Date(2026, 11, 7)
const item = (id, prioridade, ordem, extra = {}) => ({
  id,
  titulo: id,
  prioridade,
  ordem,
  ...extra,
})
const sprints = [
  { id: 's1', nome: 'Sprint 1', inicio: '2026-12-01', fim: '2026-12-13' },
  { id: 's2', nome: 'Sprint 2', inicio: '2026-12-14', fim: '2026-12-27' },
]

describe('itens do Backlog', () => {
  const itens = [
    item('login', 'media', 2),
    item('relatorio', 'baixa', 1),
    item('telas', 'alta', 1),
    item('banco', 'media', 1),
    item('velho', 'alta', 2, { apagado: true }),
  ]

  it('ficam por prioridade e, dentro dela, na ordem combinada', () => {
    expect(itensEmOrdem(itens).map((cada) => cada.id)).toEqual([
      'telas',
      'banco',
      'login',
      'relatorio',
    ])
    expect(ordemNoFim(itens, 'media')).toBe(3)
    expect(ordemNoFim(itens, 'alta')).toBe(2)
  })

  it('sobem e descem só dentro da prioridade', () => {
    expect(
      moverNaFila(itens, 'login', -1).map((cada) => [cada.id, cada.ordem]),
    ).toEqual([
      ['login', 1],
      ['banco', 2],
    ])
    // "telas" é a primeira (e única) alta: não sobe nem desce
    expect(moverNaFila(itens, 'telas', -1)).toEqual([])
    expect(moverNaFila(itens, 'telas', 1)).toEqual([])
  })

  it('mostram onde estão: no backlog, numa sprint ou feitos', () => {
    const tarefa = (coluna, prazo) => ({
      id: `t-${coluna}-${prazo}`,
      item: 'login',
      coluna,
      prazo,
    })

    expect(situacaoDoItem(itens[0], [], sprints, hoje).tipo).toBe('backlog')

    const andando = situacaoDoItem(
      itens[0],
      [
        tarefa('fazendo', '2026-12-20T23:59:00'),
        tarefa('feito', '2026-12-10T23:59:00'),
      ],
      sprints,
      hoje,
    )

    expect(andando).toMatchObject({ tipo: 'andamento', coluna: 'Fazendo' })
    expect(andando.sprint.nome).toBe('Sprint 2')
    expect(
      situacaoDoItem(itens[0], [tarefa('feito', '')], sprints, hoje).tipo,
    ).toBe('feito')
  })

  it('viram tarefa do Quadro na sprint escolhida', () => {
    expect(
      tarefaDoItem(item('login', 'alta', 1, { descricao: 'Com Google' }), {
        id: 't1',
        sprint: sprints[1],
        responsaveis: ['ana'],
        autor: 'ana',
      }),
    ).toMatchObject({
      id: 't1',
      titulo: 'login',
      descricao: 'Com Google',
      coluna: 'afazer',
      prazo: '2026-12-27T23:59:00',
      item: 'login',
    })
  })

  it('passam pela validação (prioridade e tamanho só os conhecidos)', () => {
    const grupo = validarGrupo({
      ...GRUPO_VAZIO,
      itens: [
        { id: 'a', titulo: 'A', prioridade: 'urgentissima', tamanho: 'XG' },
        { id: 'b', titulo: '', prioridade: 'alta' },
      ],
    })

    expect(grupo.itens.map((cada) => [cada.id, cada.prioridade])).toEqual([
      ['a', 'media'],
    ])
    expect(grupo.itens[0].tamanho).toBeUndefined()
  })
})

describe('o projeto num olhar', () => {
  it('junta objetivo, próxima entrega, sprint atual e backlog', () => {
    const resumo = resumoDoProjeto(
      {
        secoes: [
          {
            id: 'padrao-visao',
            titulo: 'Visão do projeto',
            texto: 'Objetivo: app de estudos para a turma\nPara quem: …',
            ordem: 1,
          },
        ],
        sprints,
        cartoes: [
          {
            id: 'x',
            titulo: 'Slides',
            coluna: 'afazer',
            prazo: '2026-12-09T23:59:00',
            item: 'login',
          },
          {
            id: 'y',
            titulo: 'Doc',
            coluna: 'feito',
            prazo: '2026-12-08T23:59:00',
          },
        ],
        itens: [item('login', 'alta', 1), item('banco', 'media', 1)],
      },
      hoje,
    )

    expect(resumo.objetivo).toBe('app de estudos para a turma')
    expect(resumo.proxima).toMatchObject({ dias: 2 })
    expect(resumo.proxima.cartao.titulo).toBe('Slides')
    expect(resumo.sprint).toMatchObject({ total: 2, feitas: 1, faltam: 6 })
    expect(resumo.sprint.sprint.nome).toBe('Sprint 1')
    expect(resumo.itens).toEqual({ backlog: 1, andamento: 1, feito: 0 })
  })

  it('o objetivo do modelo ("…") ainda não conta', () => {
    expect(resumoDoProjeto({ secoes: [] }, hoje).objetivo).toBeNull()
  })

  it('muda o objetivo na Visão (ou põe no começo)', () => {
    expect(visaoComObjetivo('Objetivo: …\nPara quem: turma', 'app')).toBe(
      'Objetivo: app\nPara quem: turma',
    )
    expect(visaoComObjetivo('Para quem: turma', ' app ')).toBe(
      'Objetivo: app\nPara quem: turma',
    )
  })
})

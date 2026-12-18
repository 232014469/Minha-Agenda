import { describe, expect, it } from 'vitest'
import {
  antecessoresDe,
  dependentesDe,
  ligarDependencia,
  montarGantt,
  proximaSprint,
  setasDoGantt,
} from './gantt'

const hoje = new Date(2026, 11, 1)
const sprints = [
  { id: 's1', nome: 'Sprint 1', inicio: '2026-12-01', fim: '2026-12-07' },
  { id: 's2', nome: 'Sprint 2', inicio: '2026-12-08', fim: '2026-12-21' },
]
const cartao = (id, extra) => ({
  id,
  titulo: id,
  coluna: 'afazer',
  responsaveis: ['ana'],
  inicio: '',
  prazo: '',
  ...extra,
})

describe('Gantt do grupo', () => {
  it('coloca sprints de tamanhos diferentes e as tarefas nas colunas', () => {
    const gantt = montarGantt({
      sprints,
      hoje,
      cartoes: [
        cartao('com início', {
          inicio: '2026-12-02',
          prazo: '2026-12-04T23:59:00',
        }),
        cartao('da sprint 2', { prazo: '2026-12-10T23:59:00' }),
        cartao('fora', { prazo: '2026-12-30T23:59:00' }),
        cartao('sem prazo'),
      ],
    })

    // Começa um dia antes do primeiro ponto (30/11)
    expect(gantt.sprints.map((sprint) => [sprint.de, sprint.ate])).toEqual([
      [1, 7],
      [8, 21],
    ])
    expect(gantt.hoje).toBe(1)
    expect(
      gantt.tarefas.map((tarefa) => [
        tarefa.cartao.id,
        tarefa.de,
        tarefa.ate,
        tarefa.marco,
      ]),
    ).toEqual([
      ['com início', 2, 4, false],
      ['da sprint 2', 8, 10, false],
      ['fora', 30, 30, true],
    ])
    expect(gantt.semData).toBe(1)
    expect(
      gantt.grupos.map((grupo) => [
        grupo.sprint?.nome ?? null,
        grupo.tarefas.map((tarefa) => tarefa.cartao.id),
      ]),
    ).toEqual([
      ['Sprint 1', ['com início']],
      ['Sprint 2', ['da sprint 2']],
      [null, ['fora']],
    ])
    expect(gantt.meses.map((mes) => [mes.mes, mes.de])).toEqual([
      [10, 0],
      [11, 1],
      [0, 32],
    ])
  })

  it('filtra por integrante', () => {
    const gantt = montarGantt({
      sprints,
      hoje,
      membro: 'bia',
      cartoes: [
        cartao('da Ana', { prazo: '2026-12-03' }),
        cartao('da Bia', { prazo: '2026-12-03', responsaveis: ['bia'] }),
      ],
    })

    expect(gantt.tarefas.map((tarefa) => tarefa.cartao.id)).toEqual(['da Bia'])
  })

  it('sugere a próxima sprint logo depois da última', () => {
    expect(proximaSprint(sprints, hoje)).toEqual({
      nome: 'Sprint 3',
      inicio: '2026-12-22',
      fim: '2027-01-04',
    })
    expect(proximaSprint([], hoje).inicio).toBe('2026-12-01')
  })

  it('liga as dependências e avisa quando uma começa antes da outra acabar', () => {
    const cartoes = [
      cartao('requisitos', { inicio: '2026-12-01', prazo: '2026-12-04' }),
      cartao('protótipo', {
        inicio: '2026-12-05',
        prazo: '2026-12-09',
        depende: ['requisitos'],
      }),
      cartao('slides', {
        inicio: '2026-12-08',
        prazo: '2026-12-12',
        depende: ['protótipo'],
      }),
    ]
    const gantt = montarGantt({ sprints: [], cartoes, hoje })

    expect(setasDoGantt(gantt.tarefas)).toEqual([
      { de: 'requisitos', para: 'protótipo', conflito: false },
      { de: 'protótipo', para: 'slides', conflito: true },
    ])
    expect([...dependentesDe('requisitos', cartoes)]).toEqual([
      'protótipo',
      'slides',
    ])
  })
})

describe('ligar dependências pelo Gantt', () => {
  const cartoes = [
    { id: 'a', depende: [] },
    { id: 'b', depende: ['a'] },
    { id: 'c', depende: ['b'] },
    { id: 'd' },
  ]

  it('sabe tudo de que uma tarefa depende', () => {
    expect([...antecessoresDe('c', cartoes)].sort()).toEqual(['a', 'b'])
  })

  it('liga, desliga e não fecha ciclos', () => {
    expect(ligarDependencia(cartoes, 'a', 'd')).toEqual({
      resultado: 'ligada',
      depende: ['a'],
    })
    // Já dependia: ligar de novo desfaz
    expect(ligarDependencia(cartoes, 'a', 'b')).toEqual({
      resultado: 'desligada',
      depende: [],
    })
    // c depende de a (por b): a não pode depender de c
    expect(ligarDependencia(cartoes, 'c', 'a').resultado).toBe('ciclo')
    expect(ligarDependencia(cartoes, 'a', 'a').resultado).toBe('mesma')
  })
})

import { describe, expect, it } from 'vitest'
import {
  curvaSuave,
  encontrosDasCurvas,
  gerarRelatorio,
  textoDoRelatorio,
  pontosDaCurva,
  valorNaCurva,
} from './relatorio'

const hoje = new Date(2026, 11, 10)
const membros = [
  { id: 'ana', nome: 'Ana', cor: 'lilas', em: 1 },
  { id: 'bia', nome: 'Bia', cor: 'azul', em: 2 },
]
const sprints = [
  { id: 's1', nome: 'Sprint 1', inicio: '2026-12-01', fim: '2026-12-07' },
  { id: 's2', nome: 'Sprint 2', inicio: '2026-12-08', fim: '2026-12-14' },
]
const cartao = (id, extra) => ({
  id,
  titulo: id,
  coluna: 'afazer',
  responsaveis: ['ana'],
  inicio: '',
  prazo: '',
  alteradoEm: 0,
  ...extra,
})
const cartoes = [
  cartao('requisitos', {
    coluna: 'feito',
    inicio: '2026-12-01',
    prazo: '2026-12-03T23:59:00',
    alteradoEm: new Date(2026, 11, 3, 15).getTime(),
  }),
  cartao('visão', {
    prazo: '2026-12-06T23:59:00',
    responsaveis: ['bia'],
  }),
  cartao('protótipo', {
    coluna: 'fazendo',
    inicio: '2026-12-08',
    prazo: '2026-12-12T23:59:00',
    responsaveis: ['ana', 'bia'],
  }),
  cartao('ideias'),
]

describe('relatório do Gantt', () => {
  const relatorio = gerarRelatorio({ sprints, cartoes, membros, hoje })

  it('conta o andamento geral e por sprint', () => {
    expect([
      relatorio.total,
      relatorio.feitas,
      relatorio.atrasadas,
      relatorio.semPrazo,
    ]).toEqual([4, 1, 1, 1])
    expect(
      relatorio.sprints.map((item) => [
        item.sprint.nome,
        item.feitas,
        item.total,
        item.situacao,
      ]),
    ).toEqual([
      ['Sprint 1', 1, 2, 'pendente'],
      ['Sprint 2', 0, 1, 'atual'],
    ])
    expect(relatorio.sprintAtual.diasRestantes).toBe(4)
  })

  it('conta cada integrante, com a carga em dias', () => {
    expect(
      relatorio.membros.map((item) => [
        item.membro.nome,
        item.total,
        item.dias,
      ]),
    ).toEqual([
      ['Ana', 3, 8],
      ['Bia', 2, 6],
    ])
  })

  it('faz o burndown até hoje', () => {
    const { pontos, total } = relatorio.burndown

    expect(total).toBe(3)
    expect(pontos[0]).toEqual({ dia: '2026-12-01', ideal: 3, restantes: 3 })
    expect(pontos.find((ponto) => ponto.dia === '2026-12-03').restantes).toBe(2)
    expect(pontos.at(-1)).toEqual({
      dia: '2026-12-14',
      ideal: 0,
      restantes: null,
    })
  })

  it('faz o burnup: entregas, demandas e o planejado em reta', () => {
    const { burnup, total } = relatorio.burndown

    expect(burnup[0]).toMatchObject({
      dia: '2026-12-01',
      feitas: 0,
      planejadas: 0,
    })
    expect(burnup.find((ponto) => ponto.dia === '2026-12-03').feitas).toBe(1)
    // Tarefas sem a hora de criação no id contam desde o começo
    expect(burnup[0].demandas).toBe(total)
    // O planejado é uma reta até o escopo todo; o futuro não tem entregas
    expect(burnup.at(-1)).toMatchObject({
      planejadas: total,
      feitas: null,
      demandas: null,
    })
  })

  it('no burnup, a tarefa criada no meio do projeto aumenta as demandas', () => {
    const criadaDia5 = `${new Date(2026, 11, 5, 10).getTime().toString(36)}-abc123`
    const { burndown } = gerarRelatorio({
      sprints,
      cartoes: [
        ...cartoes,
        cartao(criadaDia5, { prazo: '2026-12-09T23:59:00' }),
      ],
      membros,
      hoje,
    })
    const dia = (texto) =>
      burndown.burnup.find((ponto) => ponto.dia === texto).demandas

    expect(dia('2026-12-04')).toBe(3)
    expect(dia('2026-12-05')).toBe(4)
  })

  it('escreve o relatório em texto', () => {
    const texto = textoDoRelatorio(relatorio, {
      grupo: 'Projeto',
      membroDe: (id) => membros.find((membro) => membro.id === id),
      hoje,
    })

    expect(texto).toContain('Andamento: 25% (1 de 4 tarefas feitas')
    expect(texto).toContain('- visão (prazo 06/12, Bia)')
  })
})

describe('as bolinhas do burndown', () => {
  const ideal = [
    [0, 6],
    [6, 0],
  ]

  it('aparecem onde o real cruza o planejado', () => {
    // Começa junto, fica acima, depois cai abaixo do planejado
    const real = pontosDaCurva([
      [0, 6],
      [1, 6],
      [2, 6],
      [3, 1],
      [4, 1],
      [5, 0],
    ])
    const achados = encontrosDasCurvas(real, ideal)

    expect(achados).toHaveLength(2)
    expect(achados[0]).toMatchObject({ posicao: 0, valor: 6 })
    expect(achados[1].posicao).toBeGreaterThan(1)
    expect(achados[1].posicao).toBeLessThan(3.5)
  })

  it('num trecho em que andam juntas, só no começo e no fim', () => {
    const real = [
      [0, 6],
      [3, 3],
    ]

    expect(encontrosDasCurvas(real, ideal)).toEqual([
      { posicao: 0, valor: 6 },
      { posicao: 3, valor: 3 },
    ])
  })
})

describe('as curvas dos gráficos', () => {
  it('passam pelos pontos sem inventar morros', () => {
    const valores = [
      [0, 4],
      [1, 4],
      [2, 1],
      [3, 1],
    ]

    expect(curvaSuave(valores)).toMatch(/^M0\.0,4\.0 C/)
    // Nos dias, o valor é o do dado; onde ficou parado, a curva também fica
    expect(valorNaCurva(valores, 1)).toBeCloseTo(4)
    expect(valorNaCurva(valores, 0.5)).toBeCloseTo(4)
    expect(valorNaCurva(valores, 2.5)).toBeCloseTo(1)
    // Na descida, fica entre os dois valores
    const meio = valorNaCurva(valores, 1.5)

    expect(meio).toBeGreaterThan(1)
    expect(meio).toBeLessThan(4)
  })
})

describe('os pontos das curvas', () => {
  it('trocam a escada por um ponto no meio de cada trecho parado', () => {
    const escada = [
      [0, 0],
      [1, 0],
      [2, 3],
      [3, 3],
      [4, 3],
      [5, 5],
      [6, 5],
    ]

    expect(pontosDaCurva(escada)).toEqual([
      [0, 0],
      [0.5, 0],
      [3, 3],
      [5.5, 5],
      [6, 5],
    ])
  })

  it('numa linha que muda todo dia, passam por um ponto a cada 3 dias', () => {
    const todoDia = Array.from({ length: 10 }, (_, dia) => [dia, dia * 2])

    expect(pontosDaCurva(todoDia)).toEqual([
      [0, 0],
      [3, 6],
      [6, 12],
      [9, 18],
    ])
  })

  it('com o valor parado o tempo todo, viram uma reta do começo ao fim', () => {
    expect(
      pontosDaCurva([
        [0, 2],
        [1, 2],
        [2, 2],
      ]),
    ).toEqual([
      [0, 2],
      [2, 2],
    ])
    // (uma reta aqui é necessária: nada mudou)
  })
})

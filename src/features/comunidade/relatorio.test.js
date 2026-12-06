import { describe, expect, it } from 'vitest'
import { gerarRelatorio, textoDoRelatorio } from './relatorio'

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

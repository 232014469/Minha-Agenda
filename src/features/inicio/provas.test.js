import { describe, expect, it } from 'vitest'
import { nomeDoDia, panoramaDeProvas } from './provas'

// Segunda-feira, 7/12/2026, 10h
const AGORA = new Date(2026, 11, 7, 10, 0)
const materias = [
  { id: 1, nome: 'Cálculo', cor: 'verde' },
  { id: 2, nome: 'Física', cor: 'azul' },
]
let id = 0
const tarefa = (materiaId, tipo, prazo, status = 'A_FAZER') => ({
  id: ++id,
  materiaId,
  titulo: `${tipo} ${id}`,
  tipo,
  prazo,
  status,
})

describe('painel de provas', () => {
  const tarefas = [
    // Quarta, 9/12: duas provas e uma lista (dia cheio)
    tarefa(1, 'Prova', '2026-12-09T10:00:00'),
    tarefa(2, 'Prova', '2026-12-09T14:00:00'),
    tarefa(1, 'Lista de exercícios', '2026-12-09T23:59:00'),
    // Quinta, 10/12: prova com entrega na véspera (a lista acima)
    tarefa(2, 'Prova', '2026-12-10T10:00:00'),
    // Já feita e já passada: não contam
    tarefa(1, 'Prova', '2026-12-11T10:00:00', 'CONCLUIDA'),
    tarefa(1, 'Prova', '2026-12-01T10:00:00'),
    // Daqui a um mês
    tarefa(1, 'Prova', '2027-01-20T10:00:00'),
  ]
  const painel = panoramaDeProvas(tarefas, materias, AGORA)

  it('conta as provas que vêm aí', () => {
    expect(painel.numeros).toEqual({ semana: 3, mes: 3, total: 4 })
  })

  it('separa cada dia com prova, com o que mais vence nele', () => {
    expect(painel.dias.map((dia) => dia.nome)).toEqual([
      'qua, 09/12',
      'qui, 10/12',
      'qua, 20/01',
    ])
    expect(painel.dias[0].provas).toHaveLength(2)
    expect(painel.dias[0].outras.map((item) => item.materiaNome)).toEqual([
      'Cálculo',
    ])
    expect(painel.dias[1].vespera).toHaveLength(1)
  })

  it('avisa de provas no mesmo dia, dia cheio, véspera e semana pesada', () => {
    expect(painel.alertas.map((alerta) => alerta.tipo)).toEqual([
      'semana',
      'mesmo-dia',
      'dia-cheio',
      'vespera',
    ])
    expect(painel.alertas[1].detalhe).toBe('qua, 09/12: Cálculo e Física')
  })

  it('sem nada embolado, não avisa', () => {
    const calmo = panoramaDeProvas(
      [tarefa(1, 'Prova', '2026-12-09T10:00:00')],
      materias,
      AGORA,
    )

    expect(calmo.alertas).toEqual([])
  })

  it('escreve o dia da semana e a data', () => {
    expect(nomeDoDia(new Date(2026, 11, 13))).toBe('dom, 13/12')
  })
})

import { describe, expect, it } from 'vitest'
import { faltasENotas } from './faltasENotas'

const AGORA = new Date(2026, 11, 7, 10, 0)

describe('faltas e notas', () => {
  // 60 h → limite de 15 h (7 encontros de 2 h)
  const materias = [
    { id: 1, nome: 'Cálculo', cor: 'verde', cargaHoraria: 60, faltas: 12 },
    { id: 2, nome: 'Física', cor: 'azul', cargaHoraria: 60, faltas: 16 },
    { id: 3, nome: 'Química', cor: 'rosa', cargaHoraria: 60, faltas: 2 },
  ]
  const tarefas = [
    {
      id: 1,
      materiaId: 3,
      titulo: 'P2',
      tipo: 'Prova',
      avaliativa: true,
      prazo: '2026-12-10T10:00:00',
      status: 'A_FAZER',
    },
    {
      id: 2,
      materiaId: 3,
      titulo: 'P1',
      tipo: 'Prova',
      avaliativa: true,
      prazo: '2026-11-10T10:00:00',
      status: 'CONCLUIDA',
      nota: 6,
    },
  ]
  const painel = faltasENotas(materias, tarefas, AGORA)

  it('soma as faltas e o que ainda dá para faltar', () => {
    expect(painel.numeros).toEqual({ horas: 30, restam: 1 + 6, emRisco: 2 })
  })

  it('avisa do limite de faltas, do mais sério ao mais leve', () => {
    expect(painel.avisos.map((aviso) => aviso.texto)).toEqual([
      'Física: passou do limite de faltas (16 de 15 h)',
      'Cálculo: só pode faltar mais 1 encontro',
    ])
  })

  it('acha a próxima avaliação de cada matéria', () => {
    expect(painel.linhas[2].proximaAvaliacao?.titulo).toBe('P2')
    expect(painel.linhas[0].proximaAvaliacao).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import {
  calcularRetrospectiva,
  escolherPerfil,
  mesEmDestaque,
  mesesDoSemestre,
  nomeDoMes,
  semestreFinalizado,
  tarefasDoMes,
} from './resumoDoSemestre'

const materias = [
  { id: 1, nome: 'Cálculo 2', cor: 'azul', cargaHoraria: 60, faltas: 4 },
  { id: 2, nome: 'Compiladores 1', cor: 'rosa', cargaHoraria: 60, faltas: 0 },
]

const tarefa = (id, materiaId, prazo, status, extra = {}) => ({
  id,
  materiaId,
  titulo: `Tarefa ${id}`,
  tipo: 'Entrega de trabalho',
  prazo,
  status,
  ...extra,
})

const tarefas = [
  // Concluída com dois dias de folga
  tarefa(1, 1, '2026-11-10T23:59:00', 'CONCLUIDA', {
    alteradoEm: '2026-11-08T10:00:00',
  }),
  // Concluída na véspera (últimas 24 h)
  tarefa(2, 1, '2026-11-12T23:59:00', 'CONCLUIDA', {
    alteradoEm: '2026-11-12T20:00:00',
  }),
  // Concluída depois do prazo
  tarefa(3, 2, '2026-11-13T23:59:00', 'CONCLUIDA', {
    alteradoEm: '2026-11-15T09:00:00',
    tipo: 'Prova',
  }),
  tarefa(4, 2, '2026-11-25T23:59:00', 'NAO_REALIZADA'),
  tarefa(5, 1, '2026-12-01T23:59:00', 'A_FAZER'),
]

describe('retrospectiva do semestre', () => {
  it('conta entregas, pontualidade e a matéria do semestre', () => {
    const dados = calcularRetrospectiva({ materias, tarefas })

    expect(dados).toMatchObject({
      materias: 2,
      total: 5,
      concluidas: 3,
      naoRealizadas: 1,
      provas: 1,
      pontualidade: 67,
      naUltimaHora: 1,
      horasDeFalta: 4,
      semFaltas: 1,
    })
    expect(dados.campea.materia.nome).toBe('Cálculo 2')
    expect(dados.maisFaltas.materia.nome).toBe('Cálculo 2')
  })

  it('acha a semana mais puxada (de segunda a domingo)', () => {
    const { semanaPuxada, diaCorrido } = calcularRetrospectiva({
      materias,
      tarefas,
    })

    // 10, 12 e 13/11 caem na semana que começa na segunda 09/11
    expect(semanaPuxada.quantas).toBe(3)
    expect(semanaPuxada.inicio.getDate()).toBe(9)
    expect(diaCorrido).not.toBeNull()
  })

  it('sem nada no semestre, não quebra', () => {
    const dados = calcularRetrospectiva({ materias: [], tarefas: [] })

    expect(dados.total).toBe(0)
    expect(dados.pontualidade).toBeNull()
    expect(dados.campea).toBeNull()
    expect(dados.semanaPuxada).toBeNull()
    expect(dados.mediaGeral).toBeNull()
    expect(dados.perfil.nome).toBe('Começando agora')
  })

  it('escolhe o perfil pelo jeito de entregar', () => {
    const base = {
      total: 10,
      concluidas: 10,
      pontualidade: 95,
      naUltimaHora: 0,
      comData: 10,
      naoRealizadas: 0,
      apertos: 0,
    }

    expect(escolherPerfil(base).nome).toBe('Pontual de carteirinha')
    expect(
      escolherPerfil({ ...base, pontualidade: 70, naUltimaHora: 6 }).nome,
    ).toBe('Movido a prazo')
    expect(
      escolherPerfil({ ...base, pontualidade: 70, naoRealizadas: 4 }).nome,
    ).toBe('Sobrevivente')
    expect(escolherPerfil({ ...base, pontualidade: 70 }).nome).toBe('Constante')
  })

  it('lista os meses até hoje e separa as tarefas de cada um', () => {
    const hoje = new Date(2026, 11, 4)
    const meses = mesesDoSemestre(tarefas, hoje)

    expect(meses.map(nomeDoMes)).toEqual([
      'Dezembro de 2026',
      'Novembro de 2026',
    ])
    expect(meses[0].atual).toBe(true)
    expect(tarefasDoMes(tarefas, { ano: 2026, mes: 10 })).toHaveLength(4)

    const doMes = calcularRetrospectiva({
      materias,
      tarefas: tarefasDoMes(tarefas, { ano: 2026, mes: 10 }),
      tipo: 'mes',
    })

    expect(doMes.total).toBe(4)
    expect(doMes.horasDeFalta).toBeNull()
    expect(doMes.mediaGeral).toBeNull()
  })

  it('o semestre acaba quando passa o último prazo, feito ou não', () => {
    expect(semestreFinalizado(tarefas, new Date(2026, 11, 1, 12))).toBe(false)
    expect(semestreFinalizado(tarefas, new Date(2026, 11, 2))).toBe(true)
    expect(semestreFinalizado([], new Date(2027, 0, 1))).toBe(false)
  })
})

describe('o mês em destaque no botão da Retrospectiva', () => {
  const meses = [
    { ano: 2026, mes: 11, atual: true },
    { ano: 2026, mes: 10, atual: false },
  ]

  it('nos últimos dias do mês, ele mesmo; nos primeiros, o que acabou', () => {
    expect(mesEmDestaque(meses, new Date(2026, 11, 29))).toEqual(meses[0])
    expect(mesEmDestaque(meses, new Date(2026, 11, 3))).toEqual(meses[1])
    expect(mesEmDestaque(meses, new Date(2026, 11, 15))).toBeNull()
    // Mês fora da lista do semestre: nada
    expect(mesEmDestaque(meses, new Date(2026, 10, 2))).toBeNull()
  })
})

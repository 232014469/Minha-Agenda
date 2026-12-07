import { describe, expect, it } from 'vitest'
import {
  calcularIRA,
  iraComOSemestre,
  lerMencoesDoHistorico,
  pesoDoPeriodo,
  resumirHistorico,
  validarResumo,
} from './ira'

// Histórico de mentira, no formato do SIGAA (colunas lado a lado)
const HISTORICO = `
Componentes Curriculares Cursados/Cursando
Ano/Período Componente Curricular CH Turma Freq % Nota Situação
 --     MAT0025  CÁLCULO 1                       90  --  --   -   CUMP
2023.2  CIC0004  ALGORITMOS E PROGRAMAÇÃO        90  09  90,0 MM  APR
               Dr. FULANO DE TAL (90h)
2023.2  FGA0161  ENGENHARIA E AMBIENTE           60  01  79,0 MI  REP
2024.1  FGA0147  ESTRUTURA DE DADOS E ALGORITMOS 60  01  90,0 MS  APR
2024.2  # ADM0192 CALCULO FINANCEIRO             60  06  98,0 SS  APR
2025.1  MAT0026  CÁLCULO 2                       90  15  --   -   TRANC
2026.2  FGA0003  COMPILADORES 1                  60  01  100,0 -  MATR
Legenda
`

// Como o PDF costuma sair copiado: nome, professores e situação em linhas
const QUEBRADO = `
Componentes Curriculares Cursados/Cursando
Ano/Período
Letivo Componente Curricular CH Turma Freq % Nota
Situação
2022.2 CCA0015 CONTABILIDADE GERAL 1
Dr. PROFESSOR UM (60h) 60 01 98,0 MM
APR
2022.2 * MAT0025 CÁLCULO 1
Dra. PROFESSORA DOIS (60h), Dra. PROFESSORA TRÊS (30h) 90 23 97,0 SS
APR
2023.1 CCA0077 CONTABILIDADE GERAL 2
Dr. PROFESSOR QUATRO (60h) 60 02 100,0 MI
REP
2023.1 EST0023 PROBABILIDADE E ESTATÍSTICA
-- 60 03 -- -
TRANC
SIGLA SIGNIFICADO SITUAÇÃO
APR Aprovado(a) por média
Legenda
`

describe('IRA', () => {
  const disciplinas = lerMencoesDoHistorico(HISTORICO)

  it('lê período, carga horária, menção e situação de cada disciplina', () => {
    expect(
      disciplinas.map((item) => [
        item.codigo,
        item.ch,
        item.mencao,
        item.situacao,
      ]),
    ).toEqual([
      ['MAT0025', 90, null, 'CUMP'],
      ['CIC0004', 90, 'MM', 'APR'],
      ['FGA0161', 60, 'MI', 'REP'],
      ['FGA0147', 60, 'MS', 'APR'],
      ['ADM0192', 60, 'SS', 'APR'],
      ['MAT0026', 90, null, 'TRANC'],
      ['FGA0003', 60, null, 'MATR'],
    ])
  })

  it('lê também com nome, professores e situação em linhas separadas', () => {
    expect(
      lerMencoesDoHistorico(QUEBRADO).map((item) => [
        item.periodo,
        item.codigo,
        item.ch,
        item.mencao,
        item.situacao,
      ]),
    ).toEqual([
      ['2022.2', 'CCA0015', 60, 'MM', 'APR'],
      ['2022.2', 'MAT0025', 90, 'SS', 'APR'],
      ['2023.1', 'CCA0077', 60, 'MI', 'REP'],
      ['2023.1', 'EST0023', 60, null, 'TRANC'],
    ])
  })

  it('o peso é o semestre do curso, de 1 a 6 (verão vale o anterior)', () => {
    expect(pesoDoPeriodo('2023.2', '2023.2')).toBe(1)
    expect(pesoDoPeriodo('2024.1', '2023.2')).toBe(2)
    expect(pesoDoPeriodo('2024.4', '2023.2')).toBe(3)
    expect(pesoDoPeriodo('2025.1', '2023.2')).toBe(4)
    expect(pesoDoPeriodo('2030.1', '2023.2')).toBe(6)
  })

  it('calcula o IRA e como fica com as menções do semestre', () => {
    // 2023.2 peso 1, 2024.1 peso 2, 2024.2 peso 3
    const esperado = (270 + 120 + 480 + 900) / 450
    const resumo = resumirHistorico(disciplinas)

    expect(calcularIRA([{ ch: 60, mencao: 'SS', peso: 1 }])).toBe(5)
    expect(validarResumo(JSON.parse(JSON.stringify(resumo)))).toEqual(resumo)

    const conta = iraComOSemestre(
      resumo,
      [
        { codigo: 'FGA0003', ch: 60, mencao: 'SS' },
        { codigo: 'FGA0999', ch: 60, mencao: null },
      ],
      '2026.2',
    )

    expect(conta.antes).toBeCloseTo(esperado, 10)
    // 2026.2 é o 7º semestre desde 2023.2: peso 6
    expect(conta.pesoDoSemestre).toBe(6)
    expect(conta.contadas).toBe(1)
    expect(conta.depois).toBeCloseTo((1770 + 5 * 60 * 6) / (450 + 360), 10)
  })

  it('não conta duas vezes o que já tem menção no histórico', () => {
    const resumo = resumirHistorico(disciplinas)
    const conta = iraComOSemestre(
      resumo,
      [{ codigo: 'ADM0192', ch: 60, mencao: 'II' }],
      '2024.2',
    )

    expect(conta.depois).toBe(conta.antes)
  })

  it('sem histórico com menções, não há IRA', () => {
    expect(resumirHistorico([])).toBeNull()
    expect(iraComOSemestre(null, [], '2026.2').antes).toBeNull()
  })
})

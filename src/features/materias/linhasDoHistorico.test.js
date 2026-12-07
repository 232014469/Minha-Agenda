import { describe, expect, it } from 'vitest'
import { lerLinhasDoHistorico } from './linhasDoHistorico'

// Página copiada "em colunas" (dados inventados): os períodos em duas linhas
// do PDF, e a CH e a turma em blocos do tamanho de cada linha
const EM_COLUNAS = `
Ano/Período
Letivo 2024.1 2024.1 2024.2
2025.1 2025.1 *
#
NOME DA PESSOA
FGA0001 FGA0002 FGA0003 FGA0004 FGA0005 Curso
Componente Curricular DISCIPLINA UM Dr. FULANO (60h)
DISCIPLINA DOIS Dr. FULANO (90h)
DISCIPLINA TRÊS
DISCIPLINA QUATRO
DISCIPLINA CINCO
SS - 9,0 a 10,0 MS - 7,0 a 8,9 CH Turma Freq % Nota
60 90 60 01 02 30 60 60 01 -- Média 95,0 SS
80,0 MI
-- -
100,0 -
90,0 MS
Situação
APR
REP
TRANC
MATR
APR
`

// Cada campo numa linha (a 1ª página às vezes vem assim)
const CAMPO_POR_LINHA = `
2023.2
*
CIC0004
ALGORITMOS E PROGRAMAÇÃO
Dr. FULANO (90h)
90
09
90,0
MM
APR
2024.1
#
FGA0147
ESTRUTURA DE DADOS 2
60
--
--
--
APR
`

const resumo = (texto) =>
  lerLinhasDoHistorico(texto).map((item) =>
    [
      item.periodo,
      item.codigo,
      item.ch,
      String(item.mencao),
      item.situacao,
    ].join(' '),
  )

describe('linhas do histórico', () => {
  it('lê a página copiada em colunas', () => {
    expect(resumo(EM_COLUNAS)).toEqual([
      '2024.1 FGA0001 60 SS APR',
      '2024.1 FGA0002 90 MI REP',
      '2024.2 FGA0003 60 null TRANC',
      '2025.1 FGA0004 60 null MATR',
      '2025.1 FGA0005 60 MS APR',
    ])
  })

  it('lê cada campo numa linha', () => {
    expect(resumo(CAMPO_POR_LINHA)).toEqual([
      '2023.2 CIC0004 90 MM APR',
      '2024.1 FGA0147 60 null APR',
    ])
  })

  it('as duas páginas juntas, em formatos diferentes', () => {
    expect(resumo(CAMPO_POR_LINHA + EM_COLUNAS)).toHaveLength(7)
  })
})

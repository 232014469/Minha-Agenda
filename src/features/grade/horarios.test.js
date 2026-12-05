import { describe, expect, it } from 'vitest'
import {
  aulasDoDia,
  descreverHorarios,
  horariosDoCodigo,
  horariosPorSemana,
  lerAtestado,
} from './horarios'

// Atestado de matrícula do SIGAA copiado do PDF (nomes trocados)
const ATESTADO = `Portal Discente
UNIVERSIDADE DE BRASÍLIA
ATESTADO DE MATRÍCULA
Período Letivo: 2026.2 (10/08/2026 à 14/12/2026) Nível: GRADUAÇÃO
Matrícula: 000000000 Vínculo: REGULAR
Nome: FULANO DE TAL
TURMAS MATRICULADAS: 3
Cód. Componentes Curriculares/Docentes Turma Status Horário
FGA0003 COMPILADORES 1
PROFESSOR UM DA SILVA
Tipo: DISCIPLINA Local: FCTE - S2/I9
01 MATRICULADO(A) 24T23
FGA0312 MÉTODOS DE DESENVOLVIMENTO DE
SOFTWARE
PROFESSOR TRES DIAS SOUZA
Tipo: DISCIPLINA Local: FCTE - S7
03 MATRICULADO(A) 24T6 24N1 (10/08/2026 -
14/12/2026)
MAT0038 TEORIA DOS NÚMEROS 1
PROFESSOR CINCO ALVES
Tipo: DISCIPLINA Local: ICC ASS 415/10
01 MATRICULADO(A) 35N12
TABELA DE HORÁRIOS:
Horários Dom Seg Ter Qua Qui Sex Sab
14:00 -
14:55 --- FGA0003 --- FGA0003 --- --- ---
14:55 -
15:50 --- FGA0003 --- FGA0003 --- --- ---
18:00 -
18:55 --- FGA0312 --- FGA0312 --- --- ---
19:00 -
19:50 --- FGA0312 MAT0038 FGA0312 MAT0038 --- ---
19:50 -
20:40 --- --- MAT0038 --- MAT0038 --- ---
ATENÇÃO`

// O mesmo atestado copiado por outro leitor de PDF: as colunas vêm
// separadas e os docentes ficam todos no fim, cada um acima do "Tipo:"
const ATESTADO_EM_COLUNAS = `ATESTADO DE MATRÍCULA
Período Letivo:
2026.2 (10/08/2026 à 14/12/2026)
TURMAS MATRICULADAS: 2
Turma

Status

FGA0003 COMPILADORES 1

Cód.

Componentes Curriculares/Docentes

01

MATRICULADO(A)

24T23

MAT0038 TEORIA DOS NÚMEROS 1

01

MATRICULADO(A)

35N12

PROFESSOR UM DA SILVA
Tipo: DISCIPLINA
Local: FCTE - S2/I9

PROFESSORA DOIS
PROFESSOR TRES ALVES
Tipo: DISCIPLINA
Local: ICC ASS 415/10

TABELA DE HORÁRIOS:
ATENÇÃO`

describe('horários da UnB', () => {
  it('lê o código do SIGAA em dias e horas, juntando os horários seguidos', () => {
    expect(horariosDoCodigo('24T23')).toEqual([
      { dia: 2, inicio: '14:00', fim: '15:50' },
      { dia: 4, inicio: '14:00', fim: '15:50' },
    ])
    // Tarde e noite emendadas viram um bloco só
    expect(descreverHorarios(horariosDoCodigo('24T6 24N1'))).toBe(
      'Seg e Qua, 18:00–19:50',
    )
    expect(horariosPorSemana('24T6 24N1')).toBe(4)
  })

  it('lê o atestado de matrícula com o professor, sem o nome do aluno', () => {
    const lido = lerAtestado(ATESTADO)

    expect(lido.periodo).toBe('2026.2')
    expect(lido.turmas).toHaveLength(3)
    expect(lido.turmas[1]).toMatchObject({
      codigo: 'FGA0312',
      turma: '03',
      local: 'FCTE - S7',
      codigoHorario: '24T6 24N1',
      cargaHoraria: 60,
    })
    expect(lido.turmas[1].nome).toMatch(
      /^Métodos de Desenvolvimento de Software$/,
    )
    expect(lido.turmas[2].nome).toBe('Teoria dos Números 1')
    expect(descreverHorarios(lido.turmas[2].horarios)).toBe(
      'Ter e Qui, 19:00–20:40',
    )
    expect(lido.turmas[0].professor).toBe('Professor Um da Silva')
    expect(lido.turmas[1].professor).toBe('Professor Tres Dias Souza')
    expect(lido.turmas[2].professor).toBe('Professor Cinco Alves')
    expect(JSON.stringify(lido)).not.toMatch(/FULANO|000000000/i)
  })

  it('acha o professor quando os docentes vêm todos no fim', () => {
    const lido = lerAtestado(ATESTADO_EM_COLUNAS)

    expect(lido.turmas.map((turma) => turma.professor)).toEqual([
      'Professor Um da Silva',
      'Professora Dois, Professor Tres Alves',
    ])
    expect(lido.turmas[1].local).toBe('ICC ASS 415/10')
  })

  it('não confunde outro texto com um atestado', () => {
    expect(lerAtestado('nada a ver')).toBeNull()
  })

  it('lista as aulas de um dia, na ordem da hora', () => {
    const materias = [
      { id: 1, nome: 'Teoria', horarios: horariosDoCodigo('35N12') },
      { id: 2, nome: 'Gestão', horarios: horariosDoCodigo('35T23') },
    ]
    // Terça-feira
    const aulas = aulasDoDia(materias, new Date(2026, 11, 8))

    expect(aulas.map((aula) => aula.materia.nome)).toEqual(['Gestão', 'Teoria'])
  })
})

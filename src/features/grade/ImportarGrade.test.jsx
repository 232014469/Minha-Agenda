// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import DadosProvider from '../../dados/DadosProvider'
import { CHAVE } from '../../dados/armazenamento'
import ImportarGrade from './ImportarGrade'

// O leitor de PDF de verdade não roda aqui: o "PDF" do teste já é o texto
vi.mock('../../shared/pdf/textoDoPdf', async (original) => ({
  ...(await original()),
  textoDoPdf: (arquivo) => arquivo.text(),
}))

async function enviarPdf(texto) {
  const entrada = document.querySelector('.escolher-pdf-entrada')

  await act(async () => {
    fireEvent.change(entrada, {
      target: {
        files: [new File([texto], 'sigaa.pdf', { type: 'application/pdf' })],
      },
    })
  })
}

const ATESTADO = `ATESTADO DE MATRÍCULA
Período Letivo: 2026.2 (10/08/2026 à 14/12/2026)
TURMAS MATRICULADAS: 2
Cód. Componentes Curriculares/Docentes Turma Status Horário
FGA0003 COMPILADORES 1
PROFESSOR UM
Tipo: DISCIPLINA Local: FCTE - S2/I9
01 MATRICULADO(A) 24T23
MAT0038 TEORIA DOS NÚMEROS 1
PROFESSOR DOIS
Tipo: DISCIPLINA Local: ICC ASS 415/10
01 MATRICULADO(A) 35N12`

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('Importar grade do SIGAA', () => {
  it('lê o PDF do atestado, mostra o que achou e cria as matérias com horário', async () => {
    localStorage.setItem(
      CHAVE,
      JSON.stringify({
        versao: 1,
        semestre: '2026.2',
        materias: [
          { id: 1, nome: 'Compiladores 1', periodo: '2026.2', cor: 'azul' },
        ],
        tarefas: [],
      }),
    )
    render(
      <DadosProvider>
        <ImportarGrade />
      </DadosProvider>,
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Importar grade do SIGAA' }),
    )
    await enviarPdf(ATESTADO)

    expect(
      screen.getByText('Seg e Qua, 14:00–15:50 · FCTE - S2/I9'),
    ).toBeInTheDocument()
    expect(screen.getByText('Atualizar')).toBeInTheDocument()
    expect(screen.getByText('Nova')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Importar 2 matérias' }))

    const { materias } = JSON.parse(localStorage.getItem(CHAVE))

    expect(materias).toHaveLength(2)
    expect(materias[0]).toMatchObject({
      nome: 'Compiladores 1',
      cor: 'azul',
      codigo: 'FGA0003',
      local: 'FCTE - S2/I9',
      cargaHoraria: 60,
    })
    expect(materias[1]).toMatchObject({
      nome: 'Teoria dos Números 1',
      periodo: '2026.2',
      horarios: [
        { dia: 3, inicio: '19:00', fim: '20:40' },
        { dia: 5, inicio: '19:00', fim: '20:40' },
      ],
    })
    expect(screen.getByRole('status')).toHaveTextContent(
      '2 matérias com horário',
    )
  })
})

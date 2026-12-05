// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import Retrospectiva from './Retrospectiva'

const materias = [
  { id: 1, nome: 'Cálculo 2', cor: 'azul', cargaHoraria: 60, faltas: 0 },
]
const tarefas = [
  {
    id: 1,
    materiaId: 1,
    titulo: 'Lista 1',
    tipo: 'Entrega de trabalho',
    prazo: '2026-11-10T23:59:00',
    status: 'CONCLUIDA',
    alteradoEm: '2026-11-08T10:00:00',
  },
]

afterEach(cleanup)

describe('Retrospectiva', () => {
  it('passa os stories com as setas e fecha com Esc', () => {
    const aoFechar = vi.fn()

    render(
      <Retrospectiva
        materias={materias}
        tarefas={tarefas}
        recorte={{
          tipo: 'semestre',
          semestre: '2026.2',
          titulo: 'Semestre 2026.2',
          arquivo: '2026.2',
        }}
        aoFechar={aoFechar}
      />,
    )

    expect(
      screen.getByRole('dialog', { name: 'Retrospectiva · Semestre 2026.2' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Todo semestre começa com um plano'),
    ).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(
      screen.getByRole('heading', { name: 'Entregas' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Story anterior' }))
    expect(
      screen.getByText('Todo semestre começa com um plano'),
    ).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(aoFechar).toHaveBeenCalled()
  })

  it('a do mês usa só as tarefas com prazo naquele mês', () => {
    render(
      <Retrospectiva
        materias={materias}
        tarefas={[
          ...tarefas,
          { ...tarefas[0], id: 2, prazo: '2026-12-02T23:59:00' },
        ]}
        recorte={{
          tipo: 'mes',
          ano: 2026,
          mes: 10,
          titulo: 'Novembro de 2026',
          curto: 'novembro',
          arquivo: '2026-11',
        }}
        aoFechar={() => {}}
      />,
    )

    expect(
      screen.getByRole('heading', { name: 'Seu novembro.' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(screen.getByText(/entrega concluída no mês/)).toBeInTheDocument()
  })
})

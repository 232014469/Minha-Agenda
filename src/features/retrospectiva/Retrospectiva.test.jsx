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
        semestre="2026.2"
        aoFechar={aoFechar}
      />,
    )

    expect(
      screen.getByRole('dialog', { name: 'Retrospectiva do semestre 2026.2' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Wolf Study apresenta')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(screen.getByText('Você concluiu')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Story anterior' }))
    expect(screen.getByText('Wolf Study apresenta')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(aoFechar).toHaveBeenCalled()
  })
})

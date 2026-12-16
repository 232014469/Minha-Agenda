// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { lerEstudo, recarregarEstudo } from '../../features/estudo/estudoStore'
import { mudarPreferencia, recarregarPreferencias } from '../preferencias'
import RelogioDeEstudo from './RelogioDeEstudo'

const HOJE = new Date(2026, 11, 16, 15, 0)

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(HOJE)
  localStorage.clear()
  recarregarPreferencias()
  recarregarEstudo()
  mudarPreferencia('sons', false)
  mudarPreferencia('objetivo', 'estudo')
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  localStorage.clear()
  recarregarPreferencias()
  recarregarEstudo()
})

describe('relógio no modo estudo', () => {
  it('o tempo de estudo e de descanso se ajustam no próprio relógio', () => {
    render(<RelogioDeEstudo />)

    expect(screen.getByRole('timer')).toHaveTextContent('25:00')
    expect(screen.getByText('Estudo')).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Ajustar os tempos de estudo e descanso',
      }),
    )
    fireEvent.change(screen.getByLabelText('Estudo'), {
      target: { value: '50' },
    })
    fireEvent.change(screen.getByLabelText('Descanso'), {
      target: { value: '10' },
    })

    expect(screen.getByRole('timer')).toHaveTextContent('50:00')
  })

  it('o estudo terminado (ou pulado no meio) conta no tempo do dia', () => {
    render(<RelogioDeEstudo />)

    fireEvent.click(screen.getByRole('button', { name: 'Começar o relógio' }))
    act(() => {
      vi.advanceTimersByTime(25 * 60 * 1000 + 1000)
    })

    expect(screen.getByText('Descanso')).toBeInTheDocument()
    expect(lerEstudo().tempo).toEqual({ '2026-12-16': 25 })
    expect(screen.getByText('25 min hoje')).toBeInTheDocument()

    // Pula o descanso, estuda 10 min e pula: contam os 10
    fireEvent.click(
      screen.getByRole('button', { name: 'Pular para a próxima etapa' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Começar o relógio' }))
    act(() => {
      vi.advanceTimersByTime(10 * 60 * 1000 + 500)
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Pular para a próxima etapa' }),
    )

    expect(lerEstudo().tempo).toEqual({ '2026-12-16': 35 })
  })

  it('fora do modo estudo não guarda tempo', () => {
    mudarPreferencia('objetivo', 'entregas')
    render(<RelogioDeEstudo />)

    fireEvent.click(screen.getByRole('button', { name: 'Começar o relógio' }))
    act(() => {
      vi.advanceTimersByTime(26 * 60 * 1000)
    })

    expect(screen.getByText('Pausa')).toBeInTheDocument()
    expect(lerEstudo().tempo).toEqual({})
  })
})

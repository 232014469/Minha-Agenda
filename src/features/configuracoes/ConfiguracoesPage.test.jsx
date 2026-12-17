// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter } from 'react-router'
import DadosProvider from '../../dados/DadosProvider'
import ConfiguracoesPage from './ConfiguracoesPage'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

function abrir(ligada) {
  return render(
    <MemoryRouter>
      <DadosProvider opcoesDaSincronizacao={{ ligada }}>
        <ConfiguracoesPage />
      </DadosProvider>
    </MemoryRouter>,
  )
}

describe('Configurações', () => {
  it('organiza em abas; o backup, com baixar e restaurar, fica em Dados', () => {
    abrir(false)

    expect(
      screen.getByRole('heading', { name: 'Configurações' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Geral' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(
      screen.getByRole('heading', { name: 'Modo de uso' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Backup' })).toBeNull()

    fireEvent.click(screen.getByRole('tab', { name: 'Dados' }))
    expect(screen.getByRole('heading', { name: 'Backup' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Baixar backup' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Restaurar backup' }),
    ).toBeInTheDocument()
  })

  it('mostra a sincronização quando ela está ligada', () => {
    abrir(true)
    fireEvent.click(screen.getByRole('tab', { name: 'Dados' }))

    expect(
      screen.getByRole('heading', { name: 'Sincronizar aparelhos' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Criar chave' }),
    ).toBeInTheDocument()
  })
})

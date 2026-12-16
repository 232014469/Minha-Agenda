// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter } from 'react-router'
import App from '../../App'
import DadosProvider from '../../dados/DadosProvider'
import {
  lerPreferencias,
  recarregarPreferencias,
} from '../../shared/preferencias'
import { lerEstudo, recarregarEstudo } from './estudoStore'

function abrir(caminho = '/') {
  return render(
    <MemoryRouter initialEntries={[caminho]}>
      <DadosProvider>
        <App />
      </DadosProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  recarregarPreferencias()
  recarregarEstudo()
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  recarregarPreferencias()
  recarregarEstudo()
})

describe('boas-vindas e modo estudo', () => {
  it('quem chega escolhe o estudo, conta o objetivo e cai no Início do estudo', () => {
    abrir()

    const boasVindas = screen.getByRole('dialog', {
      name: 'Para que você vai usar o app?',
    })

    fireEvent.click(
      within(boasVindas).getByRole('button', {
        name: /Estudar para uma prova/,
      }),
    )
    fireEvent.change(screen.getByLabelText('Objetivo'), {
      target: { value: 'Técnico — TRT' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Começar' }))

    expect(lerPreferencias().objetivo).toBe('estudo')
    expect(lerEstudo().objetivo.nome).toBe('Técnico — TRT')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Para começar' }),
    ).toBeInTheDocument()

    // O menu do estudo: Desempenho no lugar da Comunidade, sem semestre
    const menu = screen.getByRole('navigation', { name: 'Menu principal' })

    expect(
      within(menu).getByRole('link', { name: /Desempenho/ }),
    ).toBeInTheDocument()
    expect(within(menu).queryByRole('link', { name: /Comunidade/ })).toBeNull()
    expect(screen.queryByLabelText('Semestre')).toBeNull()
  })

  it('quem escolhe a faculdade fica com as telas de entregas', () => {
    abrir()

    fireEvent.click(
      screen.getByRole('button', { name: /Organizar a faculdade/ }),
    )

    expect(lerPreferencias().objetivo).toBe('entregas')
    const menu = screen.getByRole('navigation', { name: 'Menu principal' })

    expect(
      within(menu).getByRole('link', { name: /Comunidade/ }),
    ).toBeInTheDocument()
  })

  it('cadastra uma matéria com os tópicos colados do edital', () => {
    abrir()
    fireEvent.click(
      screen.getByRole('button', { name: /Estudar para uma prova/ }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Preencher depois' }))
    fireEvent.click(screen.getByRole('link', { name: 'Ir para Matérias' }))

    fireEvent.change(screen.getByLabelText('Nome da matéria'), {
      target: { value: 'Português' },
    })
    fireEvent.change(screen.getByLabelText(/^Tópicos/), {
      target: { value: '1. Crase\n2. Regência\n3. Concordância' },
    })
    expect(screen.getByText('3 tópicos reconhecidos')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar matéria' }))

    expect(lerEstudo().materias).toHaveLength(1)
    expect(
      lerEstudo().materias[0].topicos.map((topico) => topico.nome),
    ).toEqual(['Crase', 'Regência', 'Concordância'])
  })
})

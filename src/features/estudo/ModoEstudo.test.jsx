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
  it('quem chega escolhe o estudo, conta o objetivo e os horários livres', () => {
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
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    // Livre segunda das 19h às 21h (blocos de 1 h)
    for (const hora of [19, 20]) {
      fireEvent.pointerDown(
        screen.getByRole('button', { name: `Seg ${hora}h: ocupado` }),
      )
    }
    expect(screen.getByText(/2 blocos de 1 h/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Começar' }))

    expect(lerPreferencias().objetivo).toBe('estudo')
    // O relógio de estudo fica no lugar do lembrete
    expect(lerPreferencias().cantinho).toBe('relogio')
    expect(
      screen.getByRole('region', { name: 'Relógio de estudo' }),
    ).toBeInTheDocument()
    expect(lerEstudo().objetivo.nome).toBe('Técnico — TRT')
    expect(lerEstudo().horarios.livres[1]).toEqual([19, 20])
    expect(lerEstudo().horarios.semana[1]).toEqual(['19:00', '20:00'])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    // Cai nas Matérias, para cadastrar o conteúdo
    expect(
      screen.getByRole('heading', { name: 'Nova matéria' }),
    ).toBeInTheDocument()

    // O menu do estudo: Acompanhamento no lugar da Comunidade, sem semestre
    const menu = screen.getByRole('navigation', { name: 'Menu principal' })

    expect(
      within(menu).getByRole('link', { name: /Acompanhamento/ }),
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
    fireEvent.click(screen.getByRole('button', { name: 'Preencher depois' }))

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

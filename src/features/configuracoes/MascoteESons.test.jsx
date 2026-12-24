// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {
  lerPreferencias,
  mudarPreferencia,
  recarregarPreferencias,
} from '../../shared/preferencias'
import MascoteESons from './MascoteESons'

// Quem chega pela primeira vez começa com o lembrete; aqui, com o gatinho
beforeEach(() => mudarPreferencia('cantinho', 'gatinho'))

afterEach(() => {
  cleanup()
  localStorage.clear()
  recarregarPreferencias()
})

describe('Mascote e sons', () => {
  it('escolhe o mascote e liga ou desliga os sons', () => {
    render(<MascoteESons />)

    expect(screen.getByRole('radio', { name: 'Gatinho marrom' })).toBeChecked()

    fireEvent.click(screen.getByRole('radio', { name: 'Gatinho preto' }))
    fireEvent.click(screen.getByRole('switch', { name: /Bordões/ }))
    fireEvent.click(screen.getByRole('switch', { name: /Miados/ }))

    expect(screen.getByRole('radio', { name: 'Gatinho preto' })).toBeChecked()
    // Sem sons, os bordões ficam desligados também
    expect(screen.getByRole('switch', { name: /Bordões/ })).toBeDisabled()
    // Só as preferências desta seção (as outras não importam aqui)
    expect(lerPreferencias()).toMatchObject({
      mascote: 'gato05',
      sons: false,
      bordoes: false,
      cantinho: 'gatinho',
      fonte: 'normal',
    })
  })

  it('escolhe o que fica no alto do menu; sem o gatinho, as opções dele somem', () => {
    render(<MascoteESons />)

    expect(
      screen.getByRole('radio', { name: /^Gatinho bichinho virtual/ }),
    ).toBeChecked()

    fireEvent.click(screen.getByRole('radio', { name: /^Hoje/ }))
    expect(lerPreferencias().cantinho).toBe('hoje')

    fireEvent.click(screen.getByRole('radio', { name: /^Lembrete/ }))
    expect(lerPreferencias().cantinho).toBe('lembrete')

    fireEvent.click(screen.getByRole('radio', { name: /^Relógio de estudo/ }))
    expect(lerPreferencias().cantinho).toBe('relogio')
    // Sem o gatinho, a escolha dele e os miados nem aparecem
    expect(screen.queryByRole('radio', { name: 'Gatinho marrom' })).toBeNull()
    expect(screen.queryByRole('switch', { name: /Miados/ })).toBeNull()
    expect(screen.getAllByRole('switch')).toHaveLength(1)
  })
})

describe('no tema Sóbrio', () => {
  afterEach(() => {
    delete document.documentElement.dataset.tema
  })

  it('não oferece o gatinho nem os bordões', () => {
    document.documentElement.dataset.tema = 'sobrio'
    render(<MascoteESons />)

    expect(
      screen.queryByRole('radio', { name: /Gatinho/ }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('switch', { name: /Bordões/ }),
    ).not.toBeInTheDocument()
    // Quem tinha o gatinho vê o lembrete marcado no lugar
    expect(screen.getByRole('radio', { name: /Lembrete/ })).toBeChecked()
    expect(
      screen.getByText(/No tema Sóbrio não há gatinho/),
    ).toBeInTheDocument()
  })
})

// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import {
  lerPreferencias,
  mudarPreferencia,
  recarregarPreferencias,
} from './preferencias'

afterEach(() => {
  localStorage.clear()
  recarregarPreferencias()
})

describe('preferências do aparelho', () => {
  it('na primeira vez começa com o lembrete no alto do menu', () => {
    recarregarPreferencias()

    expect(lerPreferencias()).toEqual({
      mascote: 'gato01',
      sons: true,
      bordoes: true,
      cantinho: 'lembrete',
      ceu: true,
      vidro: true,
      fonte: 'normal',
      revisao: true,
      revisaoMinutos: 60,
      revisaoDias: 5,
      lembretes: false,
    })
  })

  it('quem já usava o app continua com o gatinho', () => {
    // (o recarregar do afterEach anterior já guardou o lembrete de "novo")
    localStorage.clear()
    localStorage.setItem('wolf-study.tutorial-visto', '3')
    recarregarPreferencias()

    expect(lerPreferencias().cantinho).toBe('gatinho')
  })

  it('quem começou com o lembrete não ganha o gatinho depois', () => {
    recarregarPreferencias()
    // Os dados aparecem depois da primeira vez
    localStorage.setItem('wolf-study.tutorial-visto', '4')
    recarregarPreferencias()

    expect(lerPreferencias().cantinho).toBe('lembrete')
  })

  it('tamanho de texto desconhecido volta para o normal', () => {
    localStorage.setItem(
      'wolf-study.dados.preferencias',
      JSON.stringify({ fonte: 'gigante' }),
    )
    recarregarPreferencias()

    expect(lerPreferencias().fonte).toBe('normal')
  })

  it('quem tinha escolhido o lobinho fica com o gatinho marrom', () => {
    localStorage.setItem(
      'wolf-study.dados.preferencias',
      JSON.stringify({ mascote: 'lobo', sons: false }),
    )
    recarregarPreferencias()

    expect(lerPreferencias()).toMatchObject({ mascote: 'gato01', sons: false })
  })

  it('quem tinha desligado o gatinho fica com o relógio de estudo', () => {
    localStorage.setItem(
      'wolf-study.dados.preferencias',
      JSON.stringify({ gatinho: false }),
    )
    recarregarPreferencias()

    expect(lerPreferencias().cantinho).toBe('relogio')
    expect(lerPreferencias()).not.toHaveProperty('gatinho')
  })

  it('esquece opções que saíram do app', () => {
    localStorage.setItem(
      'wolf-study.dados.preferencias',
      JSON.stringify({ gatinhos: false, tamagotchi: false, sons: false }),
    )
    recarregarPreferencias()

    expect(lerPreferencias()).not.toHaveProperty('gatinhos')
    expect(lerPreferencias()).not.toHaveProperty('tamagotchi')
    expect(lerPreferencias().sons).toBe(false)
  })

  it('guarda a escolha e relê do armazenamento', () => {
    mudarPreferencia('mascote', 'gato03')
    mudarPreferencia('sons', false)
    recarregarPreferencias()

    expect(lerPreferencias()).toMatchObject({ mascote: 'gato03', sons: false })
  })
})

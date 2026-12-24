// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import {
  EVENTO_TEMA_APLICADO,
  lerPreferencias,
  mudarPreferencia,
  preferenciasNaTela,
  recarregarPreferencias,
  tocaBordoes,
  trocarModo,
} from './preferencias'

afterEach(() => {
  localStorage.clear()
  recarregarPreferencias()
})

describe('preferências do aparelho', () => {
  it('na primeira vez começa sóbria, com o lembrete e sem objetivo', () => {
    recarregarPreferencias()

    expect(lerPreferencias()).toEqual({
      mascote: 'gato01',
      sons: true,
      bordoes: true,
      cantinho: 'lembrete',
      ceu: false,
      fonte: 'normal',
      revisao: true,
      revisaoMinutos: 60,
      revisaoDias: 5,
      lembretes: false,
      objetivo: null,
      relogioFoco: 25,
      relogioPausa: 5,
      cantinhoGuardado: null,
    })
  })

  it('quem já usava fica nas entregas, com céu', () => {
    localStorage.clear()
    localStorage.setItem('wolf-study.dados', '{}')
    recarregarPreferencias()

    expect(lerPreferencias()).toMatchObject({
      objetivo: 'entregas',
      ceu: true,
    })
  })

  it('quem chegou agora continua sem objetivo depois que os dados aparecem', () => {
    recarregarPreferencias()
    localStorage.setItem('wolf-study.dados', '{}')
    recarregarPreferencias()

    expect(lerPreferencias().objetivo).toBeNull()
    mudarPreferencia('objetivo', 'estudo')
    recarregarPreferencias()
    expect(lerPreferencias().objetivo).toBe('estudo')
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

  it('cada modo de uso volta com o seu cantinho', () => {
    mudarPreferencia('objetivo', 'entregas')
    mudarPreferencia('cantinho', 'lembrete')

    // Primeira ida ao estudo: o relógio no lugar do lembrete
    trocarModo('estudo')
    expect(lerPreferencias()).toMatchObject({
      objetivo: 'estudo',
      cantinho: 'relogio',
    })

    // De volta à faculdade: o lembrete de novo
    trocarModo('entregas')
    expect(lerPreferencias()).toMatchObject({
      objetivo: 'entregas',
      cantinho: 'lembrete',
    })

    // O que se escolhe num modo fica nele
    trocarModo('estudo')
    mudarPreferencia('cantinho', 'hoje')
    trocarModo('entregas')
    expect(lerPreferencias().cantinho).toBe('lembrete')
    trocarModo('estudo')
    expect(lerPreferencias().cantinho).toBe('hoje')
  })

  it('quem já estava na faculdade com o relógio volta ao lembrete', () => {
    mudarPreferencia('objetivo', 'estudo')
    mudarPreferencia('cantinho', 'relogio')

    trocarModo('entregas')
    expect(lerPreferencias().cantinho).toBe('lembrete')
  })
})

describe('no tema Sóbrio (o de entrada)', () => {
  afterEach(() => {
    delete document.documentElement.dataset.tema
    window.dispatchEvent(new Event(EVENTO_TEMA_APLICADO))
  })

  it('não tem gatinho nem bordões, mas a escolha guardada volta depois', () => {
    mudarPreferencia('cantinho', 'gatinho')
    mudarPreferencia('bordoes', true)
    mudarPreferencia('objetivo', 'entregas')

    document.documentElement.dataset.tema = 'sobrio'
    expect(preferenciasNaTela()).toMatchObject({
      cantinho: 'lembrete',
      bordoes: false,
    })
    // No modo estudo, o cantinho no lugar do gatinho é o relógio
    mudarPreferencia('objetivo', 'estudo')
    expect(preferenciasNaTela().cantinho).toBe('relogio')
    expect(tocaBordoes(preferenciasNaTela())).toBe(false)

    document.documentElement.dataset.tema = 'verde'
    expect(preferenciasNaTela()).toMatchObject({
      cantinho: 'gatinho',
      bordoes: true,
    })
    expect(lerPreferencias().cantinho).toBe('gatinho')
  })

  it('os outros cantinhos ficam como estão', () => {
    mudarPreferencia('cantinho', 'hoje')
    document.documentElement.dataset.tema = 'sobrio'

    expect(preferenciasNaTela().cantinho).toBe('hoje')
  })
})

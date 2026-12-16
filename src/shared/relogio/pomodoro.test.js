import { describe, expect, it } from 'vitest'
import {
  ETAPAS,
  MINUTO,
  ajustarDuracoes,
  duracoesDe,
  minutosDeFoco,
  atualizar,
  formatar,
  iniciar,
  novoRelogio,
  pausar,
  proximaEtapa,
  reiniciar,
  restanteDe,
} from './pomodoro'

const INICIO = new Date(2026, 10, 22, 14, 0).getTime()

describe('relógio de estudo', () => {
  it('começa parado em 25 minutos de foco', () => {
    const relogio = novoRelogio(INICIO)

    expect(relogio.etapa).toBe('foco')
    expect(relogio.rodando).toBe(false)
    expect(formatar(restanteDe(relogio, INICIO))).toBe('25:00')
  })

  it('conta o tempo pelo relógio e guarda o que falta ao pausar', () => {
    const rodando = iniciar(novoRelogio(INICIO), INICIO)

    expect(formatar(restanteDe(rodando, INICIO + 90 * 1000))).toBe('23:30')

    const parado = pausar(rodando, INICIO + 10 * MINUTO)

    expect(parado.rodando).toBe(false)
    expect(restanteDe(parado, INICIO + 60 * MINUTO)).toBe(15 * MINUTO)
    expect(reiniciar(parado).restante).toBe(ETAPAS.foco.duracao)
  })

  it('ao acabar o foco conta um feito e vai para a pausa, parado', () => {
    const rodando = iniciar(novoRelogio(INICIO), INICIO)
    const depois = atualizar(rodando, INICIO + 26 * MINUTO)

    expect(depois.etapa).toBe('pausa')
    expect(depois.feitos).toBe(1)
    expect(depois.rodando).toBe(false)
    expect(atualizar(depois, INICIO + 27 * MINUTO)).toBe(depois)
  })

  it('o quarto foco leva à pausa longa; pular não conta como feito', () => {
    const tresFeitos = { ...novoRelogio(INICIO), feitos: 3 }

    expect(proximaEtapa(tresFeitos, { concluiu: true }).etapa).toBe(
      'pausaLonga',
    )

    const pulado = proximaEtapa(tresFeitos)

    expect(pulado.etapa).toBe('pausa')
    expect(pulado.feitos).toBe(3)
    expect(proximaEtapa(pulado).etapa).toBe('foco')
  })

  it('num novo dia os focos feitos voltam a zero', () => {
    const ontem = { ...novoRelogio(INICIO), feitos: 5 }

    expect(atualizar(ontem, INICIO + 24 * 60 * MINUTO).feitos).toBe(0)
  })

  it('foco e pausa do tamanho escolhido; a pausa longa é o triplo', () => {
    const duracoes = duracoesDe(50, 10)

    expect(duracoes).toEqual({
      foco: 50 * MINUTO,
      pausa: 10 * MINUTO,
      pausaLonga: 30 * MINUTO,
    })
    expect(duracoesDe(25, 3).pausaLonga).toBe(15 * MINUTO)

    const relogio = novoRelogio(INICIO, duracoes)

    expect(formatar(restanteDe(relogio, INICIO))).toBe('50:00')

    const rodando = iniciar(relogio, INICIO)
    const depois = atualizar(rodando, INICIO + 51 * MINUTO, duracoes)

    expect(depois).toMatchObject({ etapa: 'pausa', restante: 10 * MINUTO })
  })

  it('trocar os tempos muda a etapa parada no começo, não a que já andou', () => {
    const antes = duracoesDe()
    const depois = duracoesDe(45, 10)
    const parado = novoRelogio(INICIO)

    expect(ajustarDuracoes(parado, antes, depois).restante).toBe(45 * MINUTO)

    const andou = pausar(iniciar(parado, INICIO), INICIO + 5 * MINUTO)

    expect(ajustarDuracoes(andou, antes, depois)).toBe(andou)
  })

  it('conta os minutos inteiros de foco já feitos', () => {
    const rodando = iniciar(novoRelogio(INICIO), INICIO)

    expect(minutosDeFoco(rodando, INICIO + 12.5 * MINUTO)).toBe(12)
    expect(minutosDeFoco(rodando, INICIO + 40 * MINUTO)).toBe(25)
    expect(minutosDeFoco(proximaEtapa(rodando), INICIO)).toBe(0)
  })
})

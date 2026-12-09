import { describe, expect, it } from 'vitest'
import { GRUPO_VAZIO, validarGrupo } from './grupo'
import { arrastarFoto, mensagemDaFoto, recorteDaFoto } from './fotoDoMembro'

describe('foto do organograma', () => {
  it('recorta sem esticar: a proporção é sempre a do hexágono', () => {
    const larga = recorteDaFoto({ largura: 1600, altura: 900 }, {}, 0.5)

    // Imagem deitada: usa a altura toda e o meio na largura
    expect(larga).toEqual({ sx: 575, sy: 0, sw: 450, sh: 900 })

    const alta = recorteDaFoto({ largura: 600, altura: 1600 }, {}, 0.5)

    expect(alta).toEqual({ sx: 0, sy: 200, sw: 600, sh: 1200 })
    expect(alta.sw / alta.sh).toBe(0.5)
  })

  it('o zoom aproxima e o x/y anda até a borda, sem passar', () => {
    const corte = recorteDaFoto(
      { largura: 1000, altura: 1000 },
      { zoom: 2, x: 1, y: -1 },
      1,
    )

    expect(corte).toEqual({ sx: 500, sy: 0, sw: 500, sh: 500 })
    // Passou do limite: fica na borda
    expect(
      recorteDaFoto({ largura: 1000, altura: 1000 }, { zoom: 9, x: 5 }, 1).sw,
    ).toBe(250)
  })

  it('arrastar para a direita mostra mais do lado esquerdo', () => {
    expect(arrastarFoto({ x: 0, y: 0 }, 50, 0, 100).x).toBeLessThan(0)
    expect(arrastarFoto({ x: -1, y: 0 }, 500, 0, 100).x).toBe(-1)
  })

  it('o grupo só aceita foto de imagem e pequena', () => {
    const pequena = `data:image/webp;base64,${'A'.repeat(100)}`
    const grupo = validarGrupo({
      ...GRUPO_VAZIO,
      fotos: [
        { id: 'ana', imagem: pequena },
        { id: 'bia', imagem: 'javascript:alert(1)' },
        { id: 'caio', imagem: `data:image/webp;base64,${'A'.repeat(50000)}` },
        { id: 'duda', apagado: true },
      ],
    })

    expect(grupo.fotos.map((foto) => foto.id)).toEqual(['ana', 'duda'])
  })
})

describe('mensagens da foto', () => {
  it('diz o que houve e o que fazer em cada caso', () => {
    expect(mensagemDaFoto('nao-imagem', { name: 'trabalho.pdf' })).toContain(
      '(PDF) não é uma imagem',
    )
    expect(
      mensagemDaFoto('grande-demais', { size: 41 * 1024 * 1024 }),
    ).toContain('41 MB e o limite é 30 MB')
    expect(mensagemDaFoto('heic-sem-conversor')).toContain('internet')
    expect(mensagemDaFoto('heic-falhou')).toContain('Pré-Visualização')
    expect(mensagemDaFoto('nao-abriu', { name: 'x.tiff' })).toContain(
      '(TIFF): ele não lê esse formato',
    )
    expect(mensagemDaFoto('nao-abriu', { name: 'x.jpg' })).toContain(
      'parece estar corrompido',
    )
  })
})

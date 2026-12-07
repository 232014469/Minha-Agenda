import { describe, expect, it } from 'vitest'
import { mudouDeVersao, scriptPrincipal } from './versaoNova'

const html = (arquivo) =>
  `<!doctype html><html><head><script type="module" crossorigin src="/Minha-Agenda/assets/${arquivo}"></script></head></html>`

describe('versão nova publicada', () => {
  it('acha o código principal do index.html', () => {
    expect(scriptPrincipal(html('index-abc.js'))).toBe(
      '/Minha-Agenda/assets/index-abc.js',
    )
    expect(scriptPrincipal('<html></html>')).toBeNull()
  })

  it('avisa só quando o arquivo mudou de nome', () => {
    const rodando = 'https://x.github.io/Minha-Agenda/assets/index-abc.js'

    expect(mudouDeVersao(html('index-abc.js'), rodando)).toBe(false)
    expect(mudouDeVersao(html('index-def.js'), rodando)).toBe(true)
    // Sem internet ou página estranha: não avisa
    expect(mudouDeVersao('', rodando)).toBe(false)
    expect(mudouDeVersao(html('index-def.js'), null)).toBe(false)
  })
})

/**
 * Versão nova publicada: o app fica aberto por dias (numa aba ou instalado
 * no celular) e continua com o código antigo na memória. Um app antigo não
 * entende o que a versão nova guarda (uma enquete, por exemplo) e mostra os
 * grupos pela metade. Por isso, de vez em quando, o app olha o index.html
 * publicado: se o arquivo de código principal mudou de nome, saiu versão.
 */

/** O arquivo de código principal citado num index.html. */
export function scriptPrincipal(html) {
  const achado = String(html ?? '').match(
    /<script[^>]*type="module"[^>]*src="([^"]+)"/,
  )

  return achado ? achado[1] : null
}

/** O nome do arquivo (sem o caminho), para comparar. */
const nomeDoArquivo = (endereco) =>
  String(endereco ?? '')
    .split('?')[0]
    .split('/')
    .pop()

/** O index.html publicado traz um código diferente do que está rodando? */
export function mudouDeVersao(htmlPublicado, scriptRodando) {
  const publicado = scriptPrincipal(htmlPublicado)

  return Boolean(
    publicado &&
    scriptRodando &&
    nomeDoArquivo(publicado) !== nomeDoArquivo(scriptRodando),
  )
}

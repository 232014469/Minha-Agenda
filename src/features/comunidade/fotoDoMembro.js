/**
 * Foto do organograma: a pessoa escolhe a imagem, arrasta e dá zoom vendo
 * como fica no hexágono, e o que vai para o grupo é só esse recorte, pequeno
 * (cabe no grupo e não deforma: a proporção é a do hexágono).
 */

/** O hexágono do organograma tem 78 × 88: a foto sai nessa proporção. */
export const PROPORCAO = 78 / 88
export const SAIDA = { largura: 120, altura: Math.round(120 / PROPORCAO) }

const limitar = (valor, minimo, maximo) =>
  Math.min(maximo, Math.max(minimo, valor))

/**
 * O pedaço da imagem original que aparece: cobre o hexágono inteiro (sem
 * faixas vazias e sem esticar), dividido pelo `zoom` (1 a 4) e deslocado
 * por `x` e `y` (-1 a 1: de uma borda à outra).
 * Devolve `{ sx, sy, sw, sh }`, para o drawImage do canvas.
 */
export function recorteDaFoto(
  { largura, altura },
  { zoom = 1, x = 0, y = 0 } = {},
  proporcao = PROPORCAO,
) {
  // O maior pedaço com a proporção do hexágono que cabe na imagem
  let sw = largura
  let sh = largura / proporcao

  if (sh > altura) {
    sh = altura
    sw = altura * proporcao
  }

  const vezes = limitar(zoom, 1, 4)

  sw /= vezes
  sh /= vezes

  const centroX = largura / 2 + limitar(x, -1, 1) * ((largura - sw) / 2)
  const centroY = altura / 2 + limitar(y, -1, 1) * ((altura - sh) / 2)

  return { sx: centroX - sw / 2, sy: centroY - sh / 2, sw, sh }
}

/**
 * Arrastar a foto: andar `dx` pixels na prévia (de `larguraDaPrevia`) move
 * a imagem junto com o dedo (por isso o sinal trocado).
 */
export function arrastarFoto(posicao, dx, dy, larguraDaPrevia, zoom = 1) {
  // Com mais zoom, o mesmo gesto anda menos pela imagem
  const passo = 2 / (larguraDaPrevia * Math.max(1, zoom - 0.6))

  return {
    x: limitar(posicao.x - dx * passo, -1, 1),
    y: limitar(posicao.y - dy * passo, -1, 1),
  }
}

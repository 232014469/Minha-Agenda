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

/** Fotos maiores que isso nem são abertas (o celular sofreria). */
export const MAXIMO_DO_ARQUIVO = 30 * 1024 * 1024

/** "IMG_3455.HEIC" → "HEIC" (ou "sem extensão"). */
const extensaoDe = (nome) => {
  const achada = String(nome ?? '').match(/\.([a-z0-9]{1,6})$/i)

  return achada ? achada[1].toUpperCase() : null
}

const EXPORTAR_COMO_JPG =
  'No Mac, abra no Pré-Visualização → Arquivo → Exportar → JPEG; no iPhone, em Ajustes → Câmera → Formatos, escolha “Mais Compatível”.'

/**
 * A mensagem para cada jeito de a foto não dar certo, dizendo o que houve e
 * o que fazer. `motivo`: 'nao-imagem' | 'grande-demais' | 'heic-sem-conversor'
 * | 'heic-falhou' | 'nao-abriu' | 'nao-coube'.
 */
export function mensagemDaFoto(motivo, arquivo = {}) {
  const extensao = extensaoDe(arquivo.name)
  const megas = arquivo.size ? Math.ceil(arquivo.size / (1024 * 1024)) : null

  switch (motivo) {
    case 'nao-imagem':
      return `Esse arquivo${extensao ? ` (${extensao})` : ''} não é uma imagem. Escolha uma foto em JPG, PNG, WebP ou HEIC.`
    case 'grande-demais':
      return `A foto tem ${megas} MB e o limite é ${MAXIMO_DO_ARQUIVO / (1024 * 1024)} MB. Escolha uma menor ou exporte uma cópia reduzida.`
    case 'heic-sem-conversor':
      return `Esta é uma foto do iPhone (HEIC) e o conversor não carregou, talvez por falta de internet. Conecte-se e tente de novo, ou converta para JPG: ${EXPORTAR_COMO_JPG}`
    case 'heic-falhou':
      return `Não deu para converter esta foto HEIC (pode ser de um formato mais novo ou estar corrompida). Converta para JPG: ${EXPORTAR_COMO_JPG}`
    case 'nao-coube':
      return 'Mesmo comprimida, a foto ficou grande demais para o grupo. Tente aproximar mais (zoom) ou usar outra foto.'
    default:
      // Já é um formato comum: o problema é o arquivo, não o formato
      return ['JPG', 'JPEG', 'PNG', 'WEBP', 'GIF'].includes(extensao)
        ? `Não deu para abrir esta imagem (${extensao}): o arquivo parece estar corrompido ou incompleto. Abra e salve de novo, ou escolha outra foto.`
        : `O navegador não conseguiu abrir esta imagem${extensao ? ` (${extensao})` : ''}: ele não lê esse formato ou o arquivo está corrompido. Salve uma cópia como JPG ou escolha outra foto.`
  }
}

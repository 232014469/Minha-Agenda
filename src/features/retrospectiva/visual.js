/**
 * O visual da retrospectiva: papel claro, título com serifa, rótulos
 * espaçados e uma paleta calma (dourado, sálvia, petróleo, azul-marinho e
 * terracota). É o mesmo na tela e na imagem para os stories, e não muda com
 * o tema nem com o modo escuro: é como um cartão impresso.
 */
export const PALETA = {
  papel: '#f7f3ec',
  cartao: '#fffdf9',
  tinta: '#1f2d4a',
  texto: '#4a4f5c',
  suave: '#8a8478',
  linha: '#e4dccd',
  dourado: '#c49a4a',
  salvia: '#6e9479',
  petroleo: '#4f8794',
  marinho: '#2b3d63',
  terracota: '#c98563',
  rosa: '#c47f94',
}

export const SERIFA = 'Georgia, "Times New Roman", "DejaVu Serif", serif'
export const SEM_SERIFA =
  '-apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

/**
 * Ícones de traço (24×24), escritos como caminhos de SVG: servem tanto no
 * <svg> da tela quanto no canvas da imagem (Path2D).
 */
export const ICONES = {
  nuvem: ['M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 9.6 4.2 4.2 0 0 0 7 18z'],
  feito: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M7.5 12.5l3 3 6-6.5'],
  relogio: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7.5V12l3.2 2'],
  livro: [
    'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v14H6.5A2.5 2.5 0 0 0 4 19.5z',
    'M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',
  ],
  calendario: [
    'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
    'M3 10h18',
    'M8 3v4',
    'M16 3v4',
  ],
  presenca: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21a8 8 0 0 1 16 0'],
  estrela: [
    'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  ],
  coracao: [
    'M12 20s-7-4.3-9.1-8.4C1.4 8.6 3.3 5 6.7 5c2 0 3.5 1.1 4.4 2.6l.9 1.3.9-1.3C13.8 6.1 15.3 5 17.3 5c3.4 0 5.3 3.6 3.8 6.6C19 15.7 12 20 12 20z',
  ],
  trofeu: [
    'M8 4h8v5a4 4 0 0 1-8 0z',
    'M8 6H5a3 3 0 0 0 3 4',
    'M16 6h3a3 3 0 0 1-3 4',
    'M12 13v4',
    'M8 21h8',
    'M10 17h4',
  ],
  alvo: [
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
    'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    'M12 12.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1z',
  ],
}

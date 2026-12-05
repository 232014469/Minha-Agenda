import { diaEMes } from './resumoDoSemestre'
import { ICONES, SEM_SERIFA, SERIFA } from './visual'

/**
 * A retrospectiva em uma imagem 1080×1920 (9:16), do tamanho dos stories do
 * Instagram, no mesmo visual da tela: papel claro, título com serifa e os
 * números como etapas de uma trilha (cartões numerados que se alternam,
 * ligados por uma linha tracejada). O que importa fica longe das bordas de
 * cima e de baixo (as 250 px que o Instagram cobre).
 */
export const LARGURA = 1080
export const ALTURA = 1920
const MARGEM_SEGURA = 250
const X = 90

/**
 * As cores do app (do tema e do modo claro/escuro escolhidos), lidas do CSS
 * na hora de desenhar. As de reserva são as do tema verde, no modo claro.
 */
let C = coresDoApp()

function coresDoApp() {
  const raiz =
    typeof document === 'undefined'
      ? null
      : getComputedStyle(document.documentElement)
  const ler = (nome, reserva) => raiz?.getPropertyValue(nome).trim() || reserva
  const sombra = ler('--sombra', '67 45 30').split(/\s+/).join(', ')

  return {
    papel: ler('--cor-fundo', '#faf3e7'),
    cartao: ler('--cor-papel', '#fbf8f1'),
    tinta: ler('--cor-texto', '#432d1e'),
    suave: ler('--cor-texto-suave', '#6b5a4c'),
    linha: ler('--cor-borda', '#e2d7c6'),
    tema: ler('--tema', '#8f9e76'),
    temaEscuro: ler('--tema-escuro', '#6f7d55'),
    sombra: (alfa) => `rgba(${sombra}, ${alfa})`,
  }
}

/** As cores de uma matéria (as mesmas do app), lidas do CSS. */
function coresDaMateria(cor) {
  const sonda = document.createElement('span')

  sonda.className = `materia-cor-${cor}`
  sonda.style.display = 'none'
  document.body.append(sonda)

  const estilo = getComputedStyle(sonda)
  const ler = (nome, reserva) => estilo.getPropertyValue(nome).trim() || reserva
  const cores = {
    forte: ler('--painel-forte', '#f4c84a'),
    destaque: ler('--painel-destaque', '#7f5300'),
  }

  sonda.remove()

  return cores
}

/** Desenha com transparência (o canvas não mistura cores do CSS). */
function transparente(ctx, alfa, desenhar) {
  ctx.save()
  ctx.globalAlpha = alfa
  desenhar()
  ctx.restore()
}

function retangulo(ctx, x, y, largura, altura, raio) {
  ctx.beginPath()
  ctx.roundRect(x, y, largura, altura, raio)
}

/** Escreve quebrando em linhas; devolve o y logo depois do texto. */
function escrever(ctx, texto, x, y, larguraMaxima, alturaDaLinha) {
  const palavras = String(texto).split(' ')
  let linha = ''

  for (const palavra of palavras) {
    const tentativa = linha ? `${linha} ${palavra}` : palavra

    if (ctx.measureText(tentativa).width > larguraMaxima && linha) {
      ctx.fillText(linha, x, y)
      linha = palavra
      y += alturaDaLinha
    } else {
      linha = tentativa
    }
  }

  if (linha) ctx.fillText(linha, x, y)

  return y + alturaDaLinha
}

/** Corta com "…" o que não cabe numa linha. */
function caber(ctx, texto, larguraMaxima) {
  let atual = String(texto)

  if (ctx.measureText(atual).width <= larguraMaxima) return atual
  while (
    atual.length > 1 &&
    ctx.measureText(`${atual}…`).width > larguraMaxima
  ) {
    atual = atual.slice(0, -1)
  }

  return `${atual.trimEnd()}…`
}

/** Texto em caixa alta e espaçado (onde o navegador sabe espaçar). */
function espacado(ctx, texto, x, y, espaco) {
  if ('letterSpacing' in ctx) {
    ctx.letterSpacing = `${espaco}px`
    ctx.fillText(texto, x, y)
    ctx.letterSpacing = '0px'
    return
  }

  // Sem letterSpacing: letra por letra
  let atual = x
  const centro = ctx.textAlign === 'center'

  if (centro) {
    const total =
      [...texto].reduce(
        (soma, letra) => soma + ctx.measureText(letra).width,
        0,
      ) +
      espaco * (texto.length - 1)

    atual = x - total / 2
    ctx.textAlign = 'left'
  }
  for (const letra of texto) {
    ctx.fillText(letra, atual, y)
    atual += ctx.measureText(letra).width + espaco
  }
  if (centro) ctx.textAlign = 'center'
}

function icone(ctx, nome, x, y, tamanho, cor, largura = 1.8) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(tamanho / 24, tamanho / 24)
  ctx.strokeStyle = cor
  ctx.lineWidth = largura
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const caminho of ICONES[nome]) ctx.stroke(new Path2D(caminho))
  ctx.restore()
}

function nuvem(ctx, x, y, escala) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(escala, escala)
  ctx.shadowColor = C.sombra(0.1)
  ctx.shadowBlur = 30
  ctx.shadowOffsetY = 14
  ctx.fillStyle = C.cartao
  for (const [cx, cy, r] of [
    [0, 0, 60],
    [70, -30, 72],
    [150, -6, 58],
    [205, 14, 42],
    [-55, 18, 40],
  ]) {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillRect(-55, 10, 260, 48)
  ctx.restore()
}

function aviao(ctx, x, y, escala) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(escala, escala)
  ctx.shadowColor = C.sombra(0.18)
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 16
  ctx.fillStyle = C.cartao
  ctx.fill(new Path2D('M4 40 L116 4 L60 86 L48 56 Z'))
  ctx.shadowColor = 'transparent'
  ctx.fillStyle = C.linha
  ctx.fill(new Path2D('M116 4 L48 56 L60 86 Z'))
  ctx.fillStyle = C.papel
  ctx.fill(new Path2D('M116 4 L48 56 L30 50 Z'))
  ctx.strokeStyle = C.linha
  ctx.lineWidth = 1.2
  ctx.stroke(new Path2D('M4 40 L116 4 L60 86 L48 56 Z M116 4 L48 56'))
  ctx.restore()
}

function enfeites(ctx) {
  // Círculos finos no canto, sol clarinho, pontinhos e nuvens
  ctx.save()
  ctx.globalAlpha = 0.3
  ctx.strokeStyle = C.temaEscuro
  ctx.lineWidth = 2
  for (let r = 40; r <= 240; r += 34) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(LARGURA, ALTURA - 330, r * 0.8, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.globalAlpha = 0.14
  ctx.fillStyle = C.tema
  ctx.beginPath()
  ctx.arc(20, 1280, 120, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(980, 180, 170, 0, Math.PI * 2)
  ctx.globalAlpha = 0.06
  ctx.fillStyle = C.tinta
  ctx.fill()
  ctx.globalAlpha = 0.8
  ctx.fillStyle = C.temaEscuro
  for (let linha = 0; linha < 4; linha += 1) {
    for (let coluna = 0; coluna < 5; coluna += 1) {
      ctx.beginPath()
      ctx.arc(960 + coluna * 22, 740 + linha * 22, 3.4, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
  nuvem(ctx, -60, 1060, 0.9)
  nuvem(ctx, 900, 980, 0.75)
  nuvem(ctx, 860, 1820, 0.9)
}

/** Linha tracejada que passa pelos cartões, como uma trilha. */
function trilha(ctx, pontos) {
  if (pontos.length < 2) return
  ctx.save()
  ctx.strokeStyle = C.tinta
  ctx.globalAlpha = 0.55
  ctx.lineWidth = 3.5
  ctx.setLineDash([3, 13])
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(pontos[0][0], pontos[0][1])
  for (let i = 1; i < pontos.length; i += 1) {
    const [xa, ya] = pontos[i - 1]
    const [xb, yb] = pontos[i]
    const meio = (ya + yb) / 2

    ctx.bezierCurveTo(xa, meio, xb, meio, xb, yb)
  }
  ctx.stroke()
  ctx.restore()
}

/** Um cartão numerado, com ícone redondo, número, título e fitinha. */
function cartao(
  ctx,
  {
    x,
    y,
    largura,
    altura,
    cor,
    numero,
    rotulo,
    valor,
    detalhe,
    nomeDoIcone,
    valorPequeno,
  },
) {
  // Sombra e papel
  ctx.save()
  ctx.shadowColor = C.sombra(0.16)
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 18
  retangulo(ctx, x, y, largura, altura, [10, 36, 36, 36])
  ctx.fillStyle = C.cartao
  ctx.fill()
  ctx.restore()
  retangulo(ctx, x, y, largura, altura, [10, 36, 36, 36])
  ctx.strokeStyle = C.linha
  ctx.lineWidth = 2
  ctx.stroke()

  // Fitinha na lateral direita
  ctx.fillStyle = cor.forte
  ctx.beginPath()
  ctx.moveTo(x + largura - 6, y + 40)
  ctx.lineTo(x + largura + 34, y + 40)
  ctx.lineTo(x + largura + 18, y + 84)
  ctx.lineTo(x + largura + 34, y + 128)
  ctx.lineTo(x + largura - 6, y + 128)
  ctx.closePath()
  ctx.fill()

  // Ícone redondo saindo do canto
  ctx.save()
  ctx.shadowColor = C.sombra(0.25)
  ctx.shadowBlur = 18
  ctx.shadowOffsetY = 8
  ctx.beginPath()
  ctx.arc(x + 12, y + 12, 52, 0, Math.PI * 2)
  ctx.fillStyle = C.cartao
  ctx.fill()
  ctx.restore()
  ctx.beginPath()
  ctx.arc(x + 12, y + 12, 45, 0, Math.PI * 2)
  ctx.fillStyle = cor.forte
  ctx.fill()
  icone(ctx, nomeDoIcone, x + 12 - 24, y + 12 - 24, 48, cor.destaque, 2.2)

  // Número
  ctx.font = `bold 30px ${SERIFA}`
  const larguraDoNumero = ctx.measureText(numero).width + 26

  ctx.fillStyle = cor.forte
  retangulo(ctx, x + 86, y - 22, larguraDoNumero, 44, 5)
  ctx.fill()
  ctx.fillStyle = cor.destaque
  ctx.textAlign = 'left'
  ctx.fillText(numero, x + 99, y + 10)

  // Título, valor e detalhe
  ctx.fillStyle = C.tinta
  ctx.font = `bold 30px ${SEM_SERIFA}`
  espacado(ctx, rotulo.toUpperCase(), x + 76, y + 76, 4)
  ctx.font = `bold ${valorPequeno ? 56 : 78}px ${SERIFA}`
  ctx.fillText(
    caber(ctx, valor, largura - 110),
    x + 76,
    y + (valorPequeno ? 144 : 152),
  )
  ctx.fillStyle = C.tinta
  ctx.font = `30px ${SEM_SERIFA}`
  ctx.fillText(caber(ctx, detalhe, largura - 110), x + 76, y + altura - 28)
}

/** Desenha a retrospectiva no canvas (1080×1920). */
export async function desenharStory(canvas, { dados, titulo }) {
  canvas.width = LARGURA
  canvas.height = ALTURA

  const ctx = canvas.getContext('2d')

  C = coresDoApp()
  const palavra = dados.tipo === 'mes' ? 'mês' : 'semestre'

  try {
    await document.fonts?.ready
  } catch {
    // Sem a API de fontes: segue com o que tiver
  }

  ctx.fillStyle = C.papel
  ctx.fillRect(0, 0, LARGURA, ALTURA)
  enfeites(ctx)
  aviao(ctx, 760, 150, 2.2)

  // Cabeçalho
  let y = MARGEM_SEGURA + 50

  ctx.textAlign = 'left'
  ctx.fillStyle = C.temaEscuro
  ctx.font = `600 30px ${SEM_SERIFA}`
  icone(ctx, 'estrela', X, y - 30, 34, C.temaEscuro, 2)
  espacado(ctx, 'MY STUDY · RETROSPECTIVA', X + 50, y, 7)

  y += 120
  let tamanho = 118

  ctx.font = `bold ${tamanho}px ${SERIFA}`
  while (
    ctx.measureText(`${titulo}.`).width > LARGURA - X * 2 &&
    tamanho > 64
  ) {
    tamanho -= 4
    ctx.font = `bold ${tamanho}px ${SERIFA}`
  }
  ctx.fillStyle = C.tinta
  ctx.fillText(titulo, X, y)
  ctx.fillStyle = C.temaEscuro
  ctx.fillText('.', X + ctx.measureText(titulo).width, y)

  // Divisor com coração
  y += 56
  transparente(ctx, 0.7, () => {
    ctx.strokeStyle = C.temaEscuro
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(X + 40, y)
    ctx.lineTo(X + 270, y)
    ctx.moveTo(X + 350, y)
    ctx.lineTo(X + 580, y)
    ctx.stroke()
  })
  icone(ctx, 'coracao', X + 290, y - 20, 40, C.temaEscuro, 2)

  // Perfil
  y += 80
  ctx.fillStyle = C.tinta
  ctx.font = `36px ${SEM_SERIFA}`
  ctx.fillText(
    caber(
      ctx,
      `Seu perfil: ${dados.perfil.nome} ${dados.perfil.emoji}`,
      LARGURA - X * 2,
    ),
    X,
    y,
  )
  ctx.fillStyle = C.suave
  ctx.font = `30px ${SEM_SERIFA}`
  y = escrever(ctx, dados.perfil.texto, X, y + 52, LARGURA - X * 2 - 60, 40)

  // As etapas: os primeiros números que existem
  const etapas = [
    dados.total > 0 && {
      cor: coresDaMateria('amarelo'),
      nomeDoIcone: 'feito',
      rotulo: 'Entregas',
      valor: `${dados.concluidas} de ${dados.total}`,
      detalhe:
        dados.concluidas === 1 ? 'entrega concluída' : 'entregas concluídas',
    },
    dados.pontualidade !== null && {
      cor: coresDaMateria('verde'),
      nomeDoIcone: 'relogio',
      rotulo: 'No prazo',
      valor: `${dados.pontualidade}%`,
      detalhe: 'das entregas dentro do prazo',
    },
    dados.campea && {
      cor: coresDaMateria(dados.campea.materia.cor),
      nomeDoIcone: 'livro',
      rotulo: `Matéria do ${palavra}`,
      valor: dados.campea.materia.nome,
      valorPequeno: true,
      detalhe: `${dados.campea.feitas} de ${dados.campea.total} entregas`,
    },
    dados.semanaPuxada && {
      cor: coresDaMateria('laranja'),
      nomeDoIcone: 'calendario',
      rotulo: 'Semana mais puxada',
      valor: diaEMes(dados.semanaPuxada.inicio),
      detalhe: `${dados.semanaPuxada.quantas} ${dados.semanaPuxada.quantas === 1 ? 'entrega' : 'entregas'} em 7 dias`,
    },
    dados.mediaGeral !== null && {
      cor: coresDaMateria('rosa'),
      nomeDoIcone: 'estrela',
      rotulo: 'Notas',
      valor: String(dados.mediaGeral).replace('.', ','),
      detalhe: 'de média nas matérias',
    },
  ]
    .filter(Boolean)
    .slice(0, 3)

  const largura = 600
  const altura = 215
  const passo = 245
  let topo = Math.max(y + 50, 730)
  const posicoes = etapas.map((_, indice) => {
    const x = indice % 2 === 0 ? X + 40 : LARGURA - X - largura - 40
    const posicao = { x, y: topo }

    topo += passo
    return posicao
  })

  trilha(
    ctx,
    posicoes.map(({ x, y: cima }, indice) => [
      indice % 2 === 0 ? x + largura + 60 : x - 30,
      cima + altura / 2,
    ]),
  )
  etapas.forEach((etapa, indice) => {
    cartao(ctx, {
      ...etapa,
      ...posicoes[indice],
      largura,
      altura,
      numero: String(indice + 1).padStart(2, '0'),
    })
  })

  // Linha de baixo: números pequenos com ícone
  const rodape = [
    {
      nomeDoIcone: 'livro',
      valor: dados.materias,
      rotulo: dados.materias === 1 ? 'matéria' : 'matérias',
    },
    {
      nomeDoIcone: 'alvo',
      valor: dados.provas,
      rotulo: dados.provas === 1 ? 'prova' : 'provas',
    },
    dados.horasDeFalta !== null && {
      nomeDoIcone: 'presenca',
      valor: `${dados.horasDeFalta} h`,
      rotulo: 'de falta',
    },
    {
      nomeDoIcone: 'trofeu',
      valor: dados.concluidas,
      rotulo: dados.concluidas === 1 ? 'concluída' : 'concluídas',
    },
  ].filter(Boolean)
  const linhaDeBaixo = ALTURA - MARGEM_SEGURA - 210
  const coluna = (LARGURA - X * 2) / rodape.length

  transparente(ctx, 0.5, () => {
    ctx.strokeStyle = C.temaEscuro
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(X, linhaDeBaixo)
    ctx.lineTo(LARGURA - X, linhaDeBaixo)
    ctx.stroke()
  })
  ctx.textAlign = 'center'
  rodape.forEach((item, indice) => {
    const centro = X + coluna * indice + coluna / 2

    if (indice > 0) {
      ctx.strokeStyle = C.linha
      ctx.beginPath()
      ctx.moveTo(X + coluna * indice, linhaDeBaixo + 30)
      ctx.lineTo(X + coluna * indice, linhaDeBaixo + 150)
      ctx.stroke()
    }
    icone(
      ctx,
      item.nomeDoIcone,
      centro - 22,
      linhaDeBaixo + 26,
      44,
      C.tinta,
      1.6,
    )
    ctx.fillStyle = C.tinta
    ctx.font = `bold 44px ${SERIFA}`
    ctx.fillText(String(item.valor), centro, linhaDeBaixo + 122)
    ctx.fillStyle = C.suave
    ctx.font = `600 24px ${SEM_SERIFA}`
    espacado(ctx, item.rotulo.toUpperCase(), centro, linhaDeBaixo + 158, 3)
  })

  // Assinatura
  ctx.fillStyle = C.tinta
  ctx.font = `600 26px ${SEM_SERIFA}`
  espacado(
    ctx,
    `SEU ${palavra.toUpperCase()}. SEU RITMO. SEU MY STUDY.`,
    LARGURA / 2,
    ALTURA - MARGEM_SEGURA + 6,
    6,
  )
  ctx.textAlign = 'left'

  return canvas
}

/** A imagem pronta (PNG). */
export async function imagemDoStory(opcoes) {
  const canvas = await desenharStory(document.createElement('canvas'), opcoes)

  return new Promise((resolver) => canvas.toBlob(resolver, 'image/png'))
}

/**
 * Manda para os stories: no celular abre a folha de compartilhar (com o
 * Instagram na lista); onde não dá, baixa a imagem.
 */
export async function compartilharStory(opcoes) {
  const imagem = await imagemDoStory(opcoes)
  const nome = `retrospectiva-${opcoes.arquivo}.png`
  const arquivo = new File([imagem], nome, { type: 'image/png' })

  if (navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({
        files: [arquivo],
        title: `Minha retrospectiva · ${opcoes.titulo}`,
      })
      return 'compartilhado'
    } catch (erro) {
      if (erro?.name === 'AbortError') return 'cancelado'
    }
  }

  baixar(imagem, nome)

  return 'baixado'
}

export function baixar(imagem, nome) {
  const endereco = URL.createObjectURL(imagem)
  const link = document.createElement('a')

  link.href = endereco
  link.download = nome
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(endereco), 1000)
}

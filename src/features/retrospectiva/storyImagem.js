import { diaEMes } from './resumoDoSemestre'

/**
 * A retrospectiva em uma imagem 1080×1920 (9:16), do tamanho dos stories do
 * Instagram. O que importa fica longe das bordas de cima e de baixo (as
 * 250 px que o Instagram cobre com o nome, a barra e a caixa de resposta).
 */
export const LARGURA = 1080
export const ALTURA = 1920
const MARGEM_SEGURA = 250

const TITULO = '"Concert One", "Courier New", monospace'
const TEXTO = '"Courier Prime", "Courier New", monospace'

/** As três cores de uma matéria (as mesmas do app), lidas do CSS. */
function coresDaMateria(cor) {
  const sonda = document.createElement('span')

  sonda.className = `materia-cor-${cor}`
  sonda.style.display = 'none'
  document.body.append(sonda)

  const estilo = getComputedStyle(sonda)
  const ler = (nome, reserva) => estilo.getPropertyValue(nome).trim() || reserva
  const cores = {
    fundo: ler('--painel-fundo', '#fdf0c6'),
    forte: ler('--painel-forte', '#f4c84a'),
    destaque: ler('--painel-destaque', '#7f5300'),
  }

  sonda.remove()

  return cores
}

function caixa(ctx, x, y, largura, altura, raio, cor) {
  ctx.beginPath()
  ctx.roundRect(x, y, largura, altura, raio)
  ctx.fillStyle = cor
  ctx.fill()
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
  while (atual.length > 1 && ctx.measureText(`${atual}…`).width > larguraMaxima)
    atual = atual.slice(0, -1)

  return `${atual.trimEnd()}…`
}

function bolinhas(ctx) {
  // Confete de papel: bolinhas e estrelinhas soltas nas bordas (fora da
  // área segura, então podem ficar embaixo da interface do Instagram)
  const pecas = [
    [90, 120, 46, '#f39a52'],
    [980, 170, 30, '#7fbfee'],
    [880, 90, 18, '#ef93bd'],
    [150, 1790, 34, '#86bb7c'],
    [960, 1760, 52, '#b49be0'],
    [60, 1500, 16, '#f4c84a'],
    [1030, 1180, 22, '#5fc6b6'],
  ]

  for (const [x, y, raio, cor] of pecas) {
    ctx.beginPath()
    ctx.arc(x, y, raio, 0, Math.PI * 2)
    ctx.fillStyle = cor
    ctx.fill()
  }

  ctx.font = `64px ${TEXTO}`
  ctx.fillStyle = '#e8731c'
  ctx.fillText('✦', 40, 330)
  ctx.fillStyle = '#7557c0'
  ctx.fillText('✦', 980, 1620)
}

function blocoDeNumero(ctx, x, y, largura, altura, cor, numero, rotulo) {
  caixa(ctx, x, y, largura, altura, 36, cor.fundo)
  ctx.fillStyle = cor.forte
  ctx.fillRect(x, y + 28, 10, altura - 56)
  ctx.fillStyle = '#432d1e'
  ctx.textAlign = 'left'
  ctx.font = `92px ${TITULO}`
  ctx.fillText(caber(ctx, numero, largura - 72), x + 40, y + 118)
  ctx.font = `bold 30px ${TEXTO}`
  ctx.fillStyle = cor.destaque
  escrever(ctx, rotulo, x + 40, y + 168, largura - 72, 36)
}

/** Desenha a retrospectiva no canvas (1080×1920). */
export async function desenharStory(canvas, { dados, titulo }) {
  canvas.width = LARGURA
  canvas.height = ALTURA

  const ctx = canvas.getContext('2d')

  // As fontes do app, se já estiverem carregadas (senão vai a reserva)
  try {
    await Promise.all([
      document.fonts.load(`92px ${TITULO}`),
      document.fonts.load(`bold 30px ${TEXTO}`),
    ])
  } catch {
    // Sem a API de fontes: segue com a fonte de reserva
  }

  // Papel creme com uma faixa lilás no alto
  ctx.fillStyle = '#fbf3e6'
  ctx.fillRect(0, 0, LARGURA, ALTURA)
  const faixa = ctx.createLinearGradient(0, 0, 0, 900)

  faixa.addColorStop(0, '#d9c8f3')
  faixa.addColorStop(1, 'rgba(217, 200, 243, 0)')
  ctx.fillStyle = faixa
  ctx.fillRect(0, 0, LARGURA, 900)
  bolinhas(ctx)

  const x = 90
  const largura = LARGURA - x * 2
  let y = MARGEM_SEGURA + 40

  // Cabeçalho
  ctx.textAlign = 'left'
  ctx.fillStyle = '#6b5a4c'
  ctx.font = `bold 34px ${TEXTO}`
  ctx.fillText('WOLF STUDY · RETROSPECTIVA', x, y)
  y += 96
  ctx.fillStyle = '#432d1e'
  // O título encolhe se não couber (o verão tem o ☀️ a mais)
  let tamanho = 104

  ctx.font = `${tamanho}px ${TITULO}`
  while (ctx.measureText(titulo).width > largura && tamanho > 60) {
    tamanho -= 4
    ctx.font = `${tamanho}px ${TITULO}`
  }
  ctx.fillText(titulo, x, y)
  y += 60

  // Perfil
  y += 30
  caixa(ctx, x, y, largura, 300, 44, '#ffffff')
  ctx.font = `120px ${TEXTO}`
  ctx.textAlign = 'left'
  ctx.fillText(dados.perfil.emoji, x + 40, y + 160)
  ctx.fillStyle = '#7557c0'
  ctx.font = `bold 28px ${TEXTO}`
  ctx.fillText('SEU PERFIL', x + 210, y + 78)
  ctx.fillStyle = '#432d1e'
  ctx.font = `68px ${TITULO}`
  const depoisDoNome = escrever(
    ctx,
    dados.perfil.nome,
    x + 210,
    y + 150,
    largura - 250,
    70,
  )
  ctx.fillStyle = '#6b5a4c'
  ctx.font = `28px ${TEXTO}`
  escrever(
    ctx,
    dados.perfil.texto,
    x + 40,
    Math.max(depoisDoNome, y + 230),
    largura - 80,
    36,
  )
  y += 340

  // Quatro números
  const meia = (largura - 30) / 2
  const altura = 230
  // Os quatro primeiros números que existem, nesta ordem
  const numeros = [
    [
      'lilas',
      String(dados.concluidas),
      dados.concluidas === 1 ? 'entrega concluída' : 'entregas concluídas',
    ],
    dados.tipo === 'mes' && [
      'amarelo',
      String(dados.total),
      dados.total === 1 ? 'entrega no mês' : 'entregas no mês',
    ],
    dados.pontualidade !== null && [
      'laranja',
      `${dados.pontualidade}%`,
      'no prazo',
    ],
    dados.mediaGeral !== null && [
      'rosa',
      String(dados.mediaGeral).replace('.', ','),
      'média das notas',
    ],
    dados.provas > 0 && [
      'azul',
      String(dados.provas),
      dados.provas === 1 ? 'prova' : 'provas',
    ],
    dados.horasDeFalta !== null && [
      'verde',
      `${dados.horasDeFalta} h`,
      'de faltas',
    ],
    [
      'turquesa',
      String(dados.materias),
      dados.materias === 1 ? 'matéria' : 'matérias',
    ],
  ]
    .filter(Boolean)
    .slice(0, 4)

  numeros.forEach(([cor, numero, rotulo], indice) => {
    blocoDeNumero(
      ctx,
      x + (indice % 2) * (meia + 30),
      y + Math.floor(indice / 2) * (altura + 30),
      meia,
      altura,
      coresDaMateria(cor),
      numero,
      rotulo,
    )
  })
  // As linhas de números e um respiro antes do que vem embaixo
  y += Math.ceil(numeros.length / 2) * (altura + 30) + 10

  // Matéria do semestre e semana mais puxada
  if (dados.campea) {
    const cor = coresDaMateria(dados.campea.materia.cor)

    caixa(ctx, x, y, largura, 150, 36, cor.forte)
    ctx.fillStyle = cor.destaque
    ctx.font = `bold 28px ${TEXTO}`
    ctx.fillText(
      dados.tipo === 'mes' ? 'MATÉRIA DO MÊS' : 'MATÉRIA DO SEMESTRE',
      x + 40,
      y + 52,
    )
    ctx.fillStyle = '#432d1e'
    ctx.font = `52px ${TITULO}`
    ctx.fillText(
      caber(ctx, dados.campea.materia.nome, largura - 80),
      x + 40,
      y + 115,
    )
    y += 180
  }

  if (dados.semanaPuxada && y < ALTURA - MARGEM_SEGURA - 90) {
    ctx.fillStyle = '#6b5a4c'
    ctx.font = `bold 30px ${TEXTO}`
    escrever(
      ctx,
      `Semana mais puxada: ${diaEMes(dados.semanaPuxada.inicio)}, com ${dados.semanaPuxada.quantas} ${dados.semanaPuxada.quantas === 1 ? 'entrega' : 'entregas'}.`,
      x,
      y + 34,
      largura,
      40,
    )
  }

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

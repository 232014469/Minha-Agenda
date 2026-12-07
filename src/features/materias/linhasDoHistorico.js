// Igual ao limparTexto do historico.js (aqui para não importar um do outro)
const limparTexto = (texto) =>
  String(texto ?? '')
    .normalize('NFC')
    .replace(/[\u00a0\u2000-\u200b\u202f\u205f\u3000]/g, ' ')

const PERIODO = /^(\d{4}\.\d|--)$/
const PERIODO_COM_ANO = /^\d{4}\.\d$/
const CODIGO = /^[A-Z]{3}\d{4}$/
const MARCAS = new Set(['#', '*', '&', '@', '§'])
const NUMERO_OU_NADA = /^(\d+|--)$/
const FREQUENCIA = /^(\d+,\d+|--)$/
const MENCAO = /^(SS|MS|MM|MI|II|SR|-|--)$/
export const SITUACOES = new Set([
  'APR',
  'REP',
  'REPF',
  'REPMF',
  'TRANC',
  'MATR',
  'CUMP',
  'DISP',
  'CANC',
])

const mencaoDe = (texto) => (/^(SS|MS|MM|MI|II|SR)$/.test(texto) ? texto : null)

/** Pula as marcas (#, *, &) a partir de `indice`. */
function semMarcas(palavras, indice) {
  let atual = indice

  while (MARCAS.has(palavras[atual])) atual += 1

  return atual
}

/**
 * Uma disciplina "em linha": período, código, nome (e professores) e, logo
 * antes da situação, CH, turma, frequência e menção.
 */
function lerEmLinha(palavras, inicio) {
  const codigo = semMarcas(palavras, inicio + 1)

  if (!CODIGO.test(palavras[codigo] ?? '')) return null

  for (let fim = codigo + 1; fim < palavras.length; fim += 1) {
    const palavra = palavras[fim]

    if (SITUACOES.has(palavra)) {
      const meio = palavras.slice(inicio, fim)
      const ch = Number(meio.at(-4))

      return {
        fim: fim + 1,
        linha: {
          periodo: palavras[inicio],
          codigo: palavras[codigo],
          ch: Number.isFinite(ch) && meio.length >= 6 ? ch : 0,
          mencao: mencaoDe(meio.at(-1)),
          situacao: palavra,
        },
      }
    }
    // Começou outra disciplina antes da situação desta: desiste
    if (
      PERIODO.test(palavra) &&
      CODIGO.test(palavras[semMarcas(palavras, fim + 1)] ?? '')
    ) {
      return null
    }
  }

  return null
}

// Na UnB a carga horária é sempre múltiplo de 15 h
const ehCarga = (texto) =>
  /^\d+$/.test(texto) && Number(texto) % 15 === 0 && Number(texto) >= 15

/**
 * Separa as cargas horárias das turmas. Elas podem vir alternadas (CH,
 * turma, CH, turma...) ou em blocos (as CH de uma linha do PDF, depois as
 * turmas dessa linha): vale o primeiro jeito em que toda CH faz sentido.
 */
function separarCargas(numeros, blocos) {
  const total = numeros.length / 2
  const alternadas = numeros.filter((_, posicao) => posicao % 2 === 0)
  const emBlocos = []
  let posicao = 0

  for (const tamanho of blocos) {
    emBlocos.push(...numeros.slice(posicao, posicao + tamanho))
    posicao += tamanho * 2
  }

  const tudoJunto = numeros.slice(0, total)

  for (const opcao of [alternadas, emBlocos, tudoJunto]) {
    if (opcao.length === total && opcao.every(ehCarga)) return opcao.map(Number)
  }

  return null
}

/**
 * Uma página copiada "em colunas" (o Preview faz isso): todos os períodos,
 * depois todos os códigos, os nomes, os pares CH/turma, os pares
 * frequência/menção e, por fim, todas as situações. Junta pela posição.
 */
function lerEmColunas(palavras, inicio, linhaDe) {
  const periodos = []
  // Quantos períodos vieram em cada linha do texto (a CH e a turma às vezes
  // vêm em blocos desse mesmo tamanho)
  const blocos = []
  let ultimaLinha = null
  let indice = inicio

  while (indice < palavras.length) {
    if (PERIODO_COM_ANO.test(palavras[indice])) {
      if (linhaDe[indice] === ultimaLinha) blocos[blocos.length - 1] += 1
      else blocos.push(1)
      ultimaLinha = linhaDe[indice]
      periodos.push(palavras[indice])
    } else if (!MARCAS.has(palavras[indice])) break
    indice += 1
  }

  const total = periodos.length

  if (total < 2) return null

  // Os códigos (os primeiros depois dos períodos)
  while (indice < palavras.length && !CODIGO.test(palavras[indice])) {
    if (indice - inicio > 400) return null
    indice += 1
  }

  const codigos = []

  while (indice < palavras.length) {
    if (CODIGO.test(palavras[indice])) codigos.push(palavras[indice])
    else if (!MARCAS.has(palavras[indice])) break
    indice += 1
  }
  if (codigos.length !== total) return null

  // CH e turma: 2 números (ou "--") por disciplina
  let ch = null

  for (let busca = indice; busca < palavras.length; busca += 1) {
    const numeros = palavras.slice(busca, busca + total * 2)

    if (
      numeros.length === total * 2 &&
      numeros.every((palavra) => NUMERO_OU_NADA.test(palavra))
    ) {
      ch = separarCargas(numeros, blocos)
      if (ch) {
        indice = busca + total * 2
        break
      }
    }
    if (SITUACOES.has(palavras[busca])) break
  }
  if (!ch) return null

  // Frequência e menção, aos pares
  const mencoes = []

  while (indice < palavras.length - 1 && mencoes.length < total) {
    if (
      FREQUENCIA.test(palavras[indice]) &&
      MENCAO.test(palavras[indice + 1])
    ) {
      mencoes.push(mencaoDe(palavras[indice + 1]))
      indice += 2
    } else {
      indice += 1
    }
  }
  if (mencoes.length !== total) return null

  // As situações, em sequência
  while (indice < palavras.length && !SITUACOES.has(palavras[indice])) {
    indice += 1
  }

  const situacoes = palavras.slice(indice, indice + total)

  if (
    situacoes.length !== total ||
    !situacoes.every((palavra) => SITUACOES.has(palavra))
  ) {
    return null
  }

  return {
    fim: indice + total,
    linhas: periodos.map((periodo, posicao) => ({
      periodo,
      codigo: codigos[posicao],
      ch: ch[posicao],
      mencao: mencoes[posicao],
      situacao: situacoes[posicao],
    })),
  }
}

/**
 * As disciplinas do histórico do SIGAA, do jeito que o PDF vier copiado (em
 * linha, cada campo numa linha ou em colunas, até misturado entre páginas):
 * `[{ periodo, codigo, ch, mencao, situacao }]`.
 */
export function lerLinhasDoHistorico(texto) {
  const palavras = []
  // Em que linha do texto está cada palavra
  const linhaDe = []

  limparTexto(texto)
    .split('\n')
    .forEach((linha, numero) => {
      for (const palavra of linha.split(/\s+/).filter(Boolean)) {
        palavras.push(palavra)
        linhaDe.push(numero)
      }
    })

  const linhas = []
  let indice = 0

  while (indice < palavras.length) {
    if (!PERIODO.test(palavras[indice])) {
      indice += 1
      continue
    }

    const proximo = palavras[semMarcas(palavras, indice + 1)] ?? ''

    if (
      PERIODO_COM_ANO.test(palavras[indice]) &&
      PERIODO_COM_ANO.test(proximo)
    ) {
      const colunas = lerEmColunas(palavras, indice, linhaDe)

      if (colunas) {
        linhas.push(...colunas.linhas)
        indice = colunas.fim
        continue
      }
    }

    const emLinha = lerEmLinha(palavras, indice)

    if (emLinha) {
      linhas.push(emLinha.linha)
      indice = emLinha.fim
    } else {
      indice += 1
    }
  }

  return linhas
}

import { limparTexto, tabelaDeCursadas } from '../materias/historico'

/**
 * IRA da UnB (Resolução CEG nº 1/2020): média das menções, de 0 a 5,
 * ponderada pelos créditos da disciplina e pelo período do curso em que ela
 * foi cursada (1º período peso 1, 2º peso 2... do 6º em diante, peso 6).
 * Trancamentos, dispensas e aproveitamentos não entram.
 *
 *   IRA = Σ (menção × créditos × peso) / Σ (créditos × peso)
 */
export const PESO_DA_MENCAO = { SS: 5, MS: 4, MM: 3, MI: 2, II: 1, SR: 0 }
export const MENCOES = Object.keys(PESO_DA_MENCAO)

/** Situações com menção que entram no IRA (aprovado e reprovações). */
const ENTRAM = new Set(['APR', 'REP', 'REPF', 'REPMF'])

const PERIODO = /^(\d{4}\.\d|--)$/
const CODIGO = /^[A-Z]{3}\d{4}$/
const MARCAS = new Set(['#', '*', '&'])
const SITUACOES = new Set([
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

/**
 * As disciplinas do histórico com período, carga horária, menção e
 * situação: `[{ periodo, codigo, ch, mencao, situacao }]`.
 *
 * Cada disciplina começa com o período e o código e termina na situação;
 * no meio, o nome (e às vezes os professores, em outra linha). Logo antes
 * da situação vêm sempre CH, turma, frequência e menção:
 *   2022.2 CCA0015 CONTABILIDADE GERAL 1
 *   Dr. PROFESSOR (60h) 60 01 98,0 MM
 *   APR
 */
export function lerMencoesDoHistorico(texto) {
  const palavras = tabelaDeCursadas(limparTexto(texto))
    .split(/\s+/)
    .filter(Boolean)
  const disciplinas = []
  let atual = null

  palavras.forEach((palavra, indice) => {
    if (PERIODO.test(palavra)) {
      let seguinte = indice + 1

      while (MARCAS.has(palavras[seguinte])) seguinte += 1
      if (CODIGO.test(palavras[seguinte] ?? '')) {
        atual = { periodo: palavra, codigo: palavras[seguinte], inicio: indice }
      }
      return
    }
    if (!atual || !SITUACOES.has(palavra)) return

    const meio = palavras.slice(atual.inicio, indice)
    const mencao = meio.at(-1)
    const ch = Number(meio.at(-4))

    disciplinas.push({
      periodo: atual.periodo,
      codigo: atual.codigo,
      ch: Number.isFinite(ch) ? ch : 0,
      mencao: mencao in PESO_DA_MENCAO ? mencao : null,
      situacao: palavra,
    })
    atual = null
  })

  return disciplinas
}

/**
 * O peso de um período: o semestre do curso em que ele cai, contado a partir
 * do primeiro período do histórico (1, 2, 3... até 6). O verão (".3" ou
 * ".4") vale o mesmo que o semestre regular anterior.
 */
export function pesoDoPeriodo(periodo, primeiro) {
  const [ano, parte] = String(periodo).split('.').map(Number)
  const [ano0, parte0] = String(primeiro).split('.').map(Number)

  if (!ano || !ano0) return 1

  const semestre = (p) => (p >= 2 ? 2 : 1)
  const indice = (ano - ano0) * 2 + semestre(parte) - semestre(parte0) + 1

  return Math.min(Math.max(indice, 1), 6)
}

/** O IRA de uma lista `[{ ch, mencao, peso }]` (null se não há nada). */
export function calcularIRA(itens) {
  let soma = 0
  let pesos = 0

  for (const { ch, mencao, peso } of itens) {
    if (!(mencao in PESO_DA_MENCAO) || !(ch > 0) || !(peso > 0)) continue
    soma += PESO_DA_MENCAO[mencao] * ch * peso
    pesos += ch * peso
  }

  return pesos ? soma / pesos : null
}

/**
 * O resumo do histórico que fica guardado: só as somas do IRA (nada de
 * menções por disciplina), o primeiro período (para o peso dos próximos) e
 * os códigos do último período com menção (para não contar duas
 * vezes uma matéria do semestre atual).
 */
export function resumirHistorico(disciplinas) {
  const periodos = disciplinas
    .map((item) => item.periodo)
    .filter((periodo) => /^\d{4}\.\d$/.test(periodo))
    .sort()
  const primeiro = periodos[0]
  const entram = disciplinas.filter(
    (item) => ENTRAM.has(item.situacao) && item.mencao in PESO_DA_MENCAO,
  )
  // O último período com alguma menção já lançada
  const ultimo = entram
    .map((item) => item.periodo)
    .sort()
    .at(-1)

  if (!primeiro || !entram.length) return null

  let soma = 0
  let base = 0

  for (const item of entram) {
    const peso = pesoDoPeriodo(item.periodo, primeiro)

    soma += PESO_DA_MENCAO[item.mencao] * item.ch * peso
    base += item.ch * peso
  }

  return {
    soma,
    base,
    primeiro,
    ultimo,
    jaContadas: entram
      .filter((item) => item.periodo === ultimo)
      .map((item) => item.codigo),
  }
}

/**
 * O IRA do histórico (`resumo`) e como fica com as menções do semestre
 * atual. `atuais`: `[{ codigo, ch, mencao }]` (sem menção não entra);
 * `periodoAtual`: "2026.2".
 */
export function iraComOSemestre(resumo, atuais, periodoAtual) {
  if (!resumo) {
    return { antes: null, depois: null, pesoDoSemestre: 1, contadas: 0 }
  }

  const peso = pesoDoPeriodo(periodoAtual, resumo.primeiro)
  const repetidas =
    resumo.ultimo === periodoAtual ? new Set(resumo.jaContadas) : new Set()
  const doSemestre = atuais.filter(
    (item) =>
      item.mencao in PESO_DA_MENCAO &&
      item.ch > 0 &&
      !repetidas.has(item.codigo),
  )
  let soma = resumo.soma
  let base = resumo.base

  for (const item of doSemestre) {
    soma += PESO_DA_MENCAO[item.mencao] * item.ch * peso
    base += item.ch * peso
  }

  return {
    antes: resumo.base ? resumo.soma / resumo.base : null,
    depois: base ? soma / base : null,
    pesoDoSemestre: peso,
    contadas: doSemestre.length,
  }
}

/** O resumo guardado, conferido (ou null). */
export function validarResumo(valor) {
  if (!valor || typeof valor !== 'object') return null

  const { soma, base, primeiro, ultimo, jaContadas } = valor

  if (!(Number.isFinite(soma) && Number.isFinite(base) && base > 0)) return null
  if (!/^\d{4}\.\d$/.test(primeiro) || !/^\d{4}\.\d$/.test(ultimo)) {
    return null
  }

  return {
    soma,
    base,
    primeiro,
    ultimo,
    jaContadas: Array.isArray(jaContadas)
      ? jaContadas.filter((codigo) => typeof codigo === 'string').slice(0, 30)
      : [],
  }
}

/** "4,1234" (como no SIGAA). */
export const formatarIRA = (valor) =>
  valor === null || valor === undefined
    ? '—'
    : valor.toFixed(4).replace('.', ',')

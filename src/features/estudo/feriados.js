/**
 * Feriados nacionais do Brasil e fins de semana, para sinalizar no
 * cronograma (estudar nesses dias continua possível). Os móveis vêm da
 * Páscoa: Carnaval (47 dias antes), Sexta-feira Santa (2 antes) e Corpus
 * Christi (60 depois). Carnaval e Corpus Christi são pontos facultativos.
 */

const FIXOS = {
  '01-01': 'Confraternização Universal',
  '04-21': 'Tiradentes',
  '05-01': 'Dia do Trabalho',
  '09-07': 'Independência do Brasil',
  '10-12': 'Nossa Senhora Aparecida',
  '11-02': 'Finados',
  '11-15': 'Proclamação da República',
  '11-20': 'Dia da Consciência Negra',
  '12-25': 'Natal',
}

const chave = (data) =>
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(
    data.getDate(),
  ).padStart(2, '0')}`

/** O domingo de Páscoa do ano (algoritmo de Meeus/Jones/Butcher). */
export function pascoa(ano) {
  const a = ano % 19
  const b = Math.floor(ano / 100)
  const c = ano % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mes = Math.floor((h + l - 7 * m + 114) / 31)
  const dia = ((h + l - 7 * m + 114) % 31) + 1

  return new Date(ano, mes - 1, dia)
}

const moveis = new Map()

/** Os feriados móveis do ano: { "AAAA-MM-DD": { nome, facultativo } }. */
function feriadosMoveis(ano) {
  if (!moveis.has(ano)) {
    const domingo = pascoa(ano)
    const mais = (dias) =>
      chave(
        new Date(
          domingo.getFullYear(),
          domingo.getMonth(),
          domingo.getDate() + dias,
        ),
      )

    moveis.set(ano, {
      [mais(-48)]: { nome: 'Carnaval', facultativo: true },
      [mais(-47)]: { nome: 'Carnaval', facultativo: true },
      [mais(-2)]: { nome: 'Sexta-feira Santa', facultativo: false },
      [mais(60)]: { nome: 'Corpus Christi', facultativo: true },
    })
  }

  return moveis.get(ano)
}

/**
 * O feriado do dia ("AAAA-MM-DD"): `{ nome, facultativo }`, ou null.
 */
export function feriadoDe(dia) {
  const fixo = FIXOS[dia.slice(5)]

  if (fixo) return { nome: fixo, facultativo: false }

  return feriadosMoveis(Number(dia.slice(0, 4)))[dia] ?? null
}

/** Sábado ou domingo. */
export function ehFimDeSemana(dia) {
  const [ano, mes, numero] = dia.split('-').map(Number)
  const semana = new Date(ano, mes - 1, numero).getDay()

  return semana === 0 || semana === 6
}

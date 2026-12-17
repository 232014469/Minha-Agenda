import { NIVEIS, diaDe, diasEntre, nivelDaNota, nivelMedio } from './estudo'

/** Nome curto de cada tipo de bloco do cronograma. */
export const TIPOS_DO_BLOCO = {
  novo: 'Primeiro estudo',
  revisao: 'Revisão',
  reforco: 'Reforço',
  feito: 'Feito',
}

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

/** "qua, 16/12" */
export function formatarDia(chave) {
  const data = diaDe(chave)
  const dd = String(data.getDate()).padStart(2, '0')
  const mm = String(data.getMonth() + 1).padStart(2, '0')

  return `${SEMANA[data.getDay()]}, ${dd}/${mm}`
}

/** 7.5 → "7,5"; sem valor → "—". */
export function virgula(numero) {
  return numero === null || numero === undefined
    ? '—'
    : String(numero).replace('.', ',')
}

/** Quando o tópico volta para revisão, em palavras. */
export function quandoRevisar(proxima, hoje) {
  if (!proxima) return 'ainda não estudado'

  const dias = diasEntre(hoje, proxima)

  if (dias < -1) return `revisão atrasada há ${-dias} dias`
  if (dias === -1) return 'revisão atrasada desde ontem'
  if (dias === 0) return 'revisar hoje'
  if (dias === 1) return 'revisar amanhã'
  return `revisar em ${dias} dias`
}

/** "faltam 75 dias para a prova" / "a prova é hoje" / "a prova já passou". */
export function textoDaContagem(dias) {
  if (dias === null) return ''
  if (dias < 0) return 'a prova já passou'
  if (dias === 0) return 'a prova é hoje'
  if (dias === 1) return 'a prova é amanhã'
  return `faltam ${dias} dias para a prova`
}

/** 60 → "1 h"; 90 → "1 h 30"; 45 → "45 min". */
export function textoDaDuracao(minutos) {
  if (minutos < 60) return `${minutos} min`

  const resto = minutos % 60

  return `${Math.floor(minutos / 60)} h${resto ? ` ${resto}` : ''}`
}

/** O nome do nível de um valor guardado (8 → "Avançado"). */
export function nomeDoNivel(nota) {
  return NIVEIS[nivelDaNota(nota) - 1].nome
}

/** O domínio (0 a 10) como nível médio: "3,8"; sem estudo, "—". */
export function textoDoNivel(dominio) {
  return virgula(nivelMedio(dominio))
}

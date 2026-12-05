import {
  ehAtrasada,
  ehConcluida,
  ehNaoRealizada,
  inicioDaSemana,
} from './agendaUtils'

/** Em que pé está a entrega: concluída, atrasada (ou não feita) ou pendente. */
export function situacaoDaEntrega(item, agora = new Date()) {
  if (ehConcluida(item.status)) return 'concluidas'
  if (ehNaoRealizada(item.status) || ehAtrasada(item, agora)) return 'atrasadas'

  return 'pendentes'
}

const doisDigitos = (numero) => String(numero).padStart(2, '0')

/**
 * As entregas do semestre, semana a semana (de segunda a domingo), da
 * semana do primeiro prazo até a do último, sem pular as semanas vazias.
 * Cada semana diz quantas entregas tem e em que situação estão, e se é a
 * semana de hoje.
 */
export function entregasPorSemana(itens, agora = new Date()) {
  const prazos = itens
    .map((item) => new Date(item.prazo))
    .filter((data) => Number.isFinite(data.getTime()))

  if (!prazos.length) return []

  const primeira = inicioDaSemana(new Date(Math.min(...prazos)))
  const ultima = inicioDaSemana(new Date(Math.max(...prazos)))
  const semanaDeHoje = inicioDaSemana(agora).getTime()
  const semanas = []

  for (let indice = 0; ; indice += 1) {
    const inicio = new Date(
      primeira.getFullYear(),
      primeira.getMonth(),
      primeira.getDate() + indice * 7,
    )

    if (inicio > ultima) break

    semanas.push({
      inicio,
      rotulo: `${doisDigitos(inicio.getDate())}/${doisDigitos(inicio.getMonth() + 1)}`,
      atual: inicio.getTime() === semanaDeHoje,
      concluidas: 0,
      pendentes: 0,
      atrasadas: 0,
      total: 0,
    })
  }

  for (const item of itens) {
    const prazo = new Date(item.prazo)

    if (!Number.isFinite(prazo.getTime())) continue

    const inicio = inicioDaSemana(prazo).getTime()
    const semana = semanas.find((cada) => cada.inicio.getTime() === inicio)

    if (!semana) continue
    semana[situacaoDaEntrega(item, agora)] += 1
    semana.total += 1
  }

  return semanas
}

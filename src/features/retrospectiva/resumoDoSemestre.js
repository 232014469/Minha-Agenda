import {
  ehConcluida,
  ehNaoRealizada,
  inicioDaSemana,
} from '../agenda/agendaUtils'
import { situacaoDasFaltas } from '../faltas/faltas'
import { calcularNotas } from '../notas/notas'

const DIAS = [
  'domingo',
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
]

const UM_DIA = 24 * 60 * 60 * 1000

/**
 * O "tipo de estudante" do semestre, pelo jeito de entregar. Vai do mais
 * específico ao mais geral: o primeiro que bate é o escolhido.
 */
export function escolherPerfil({
  total,
  concluidas,
  pontualidade,
  naUltimaHora,
  comData,
  naoRealizadas,
  apertos,
}) {
  if (total === 0) {
    return {
      emoji: '🌱',
      nome: 'Começando agora',
      texto: 'O semestre ainda está para ser escrito. Bora encher essa agenda!',
    }
  }
  if (pontualidade !== null && pontualidade >= 90 && concluidas >= 5) {
    return {
      emoji: '⏰',
      nome: 'Pontual de carteirinha',
      texto: 'Quase tudo entregue antes do prazo. Organização nível máximo.',
    }
  }
  if (comData >= 4 && naUltimaHora / comData >= 0.5) {
    return {
      emoji: '🔥',
      nome: 'Movido a prazo',
      texto:
        'Boa parte das entregas saiu nas últimas 24 horas. A adrenalina é sua parceira de estudo.',
    }
  }
  if (concluidas >= 30) {
    return {
      emoji: '🏃',
      nome: 'Maratonista',
      texto: `Foram ${concluidas} entregas concluídas. Fôlego de sobra!`,
    }
  }
  if (naoRealizadas >= 3 || apertos > 0) {
    return {
      emoji: '🛟',
      nome: 'Sobrevivente',
      texto: 'Teve perrengue, mas você chegou até aqui. Isso conta muito.',
    }
  }

  return {
    emoji: '🐢',
    nome: 'Constante',
    texto: 'Um passo de cada vez, sem parar. Devagar e sempre chega.',
  }
}

/**
 * Os números da retrospectiva do semestre, a partir das matérias e das
 * tarefas dele:
 * - entregas: total, concluídas, não realizadas, provas;
 * - pontualidade: das concluídas, quantas foram marcadas até o prazo (pelo
 *   momento em que mudaram de situação) e quantas nas últimas 24 horas;
 * - a matéria do semestre (mais entregas concluídas);
 * - a semana mais puxada e o dia da semana com mais prazos;
 * - faltas (horas) e notas (média das matérias que já têm nota);
 * - o perfil, que resume tudo.
 *
 * Com `tipo: 'mes'` (as tarefas já filtradas pelo mês), faltas e notas
 * ficam de fora (`null`): elas só existem para o semestre inteiro.
 */
export function calcularRetrospectiva({
  materias = [],
  tarefas = [],
  tipo = 'semestre',
}) {
  const doMes = tipo === 'mes'
  const total = tarefas.length
  const concluidas = tarefas.filter((tarefa) => ehConcluida(tarefa.status))
  const naoRealizadas = tarefas.filter((tarefa) =>
    ehNaoRealizada(tarefa.status),
  ).length

  const comData = concluidas.filter(
    (tarefa) => tarefa.alteradoEm && tarefa.prazo,
  )
  const antesDoPrazo = (tarefa) =>
    new Date(tarefa.prazo) - new Date(tarefa.alteradoEm)
  const noPrazo = comData.filter((tarefa) => antesDoPrazo(tarefa) >= 0).length
  const naUltimaHora = comData.filter((tarefa) => {
    const folga = antesDoPrazo(tarefa)

    return folga >= 0 && folga < UM_DIA
  }).length
  const pontualidade = comData.length
    ? Math.round((noPrazo / comData.length) * 100)
    : null

  const provas = tarefas.filter((tarefa) =>
    /prova/i.test(tarefa.tipo ?? ''),
  ).length

  // A matéria do semestre: a com mais entregas concluídas
  const porMateria = materias
    .map((materia) => ({
      materia,
      feitas: concluidas.filter((tarefa) => tarefa.materiaId === materia.id)
        .length,
      total: tarefas.filter((tarefa) => tarefa.materiaId === materia.id).length,
    }))
    .sort((a, b) => b.feitas - a.feitas || b.total - a.total)
  const campea = porMateria[0]?.feitas ? porMateria[0] : null

  // A semana com mais prazos e o dia da semana mais corrido
  const semanas = new Map()
  const dias = Array(7).fill(0)

  for (const tarefa of tarefas) {
    if (!tarefa.prazo) continue

    const prazo = new Date(tarefa.prazo)
    const inicio = inicioDaSemana(prazo)
    const chave = inicio.getTime()

    semanas.set(chave, {
      inicio,
      quantas: (semanas.get(chave)?.quantas ?? 0) + 1,
    })
    dias[prazo.getDay()] += 1
  }

  const semanaPuxada =
    [...semanas.values()].sort(
      (a, b) => b.quantas - a.quantas || a.inicio - b.inicio,
    )[0] ?? null
  const maisDia = Math.max(...dias)
  const diaCorrido =
    maisDia > 0 ? { nome: DIAS[dias.indexOf(maisDia)], quantas: maisDia } : null

  // Faltas
  const faltas = materias.map((materia) => ({
    materia,
    ...situacaoDasFaltas(materia),
  }))
  const horasDeFalta = faltas.reduce((soma, item) => soma + item.faltas, 0)
  const semFaltas = faltas.filter((item) => item.faltas === 0).length
  const maisFaltas =
    [...faltas].sort((a, b) => b.faltas - a.faltas)[0]?.faltas > 0
      ? [...faltas].sort((a, b) => b.faltas - a.faltas)[0]
      : null
  const apertos = doMes
    ? 0
    : faltas.filter(
        (item) => item.nivel === 'perigo' || item.nivel === 'reprovado',
      ).length

  // Notas: só as matérias que já têm alguma nota
  const notas = (doMes ? [] : materias)
    .map((materia) => ({
      materia,
      ...calcularNotas(materia, tarefas, {
        reprovadoPorFalta: situacaoDasFaltas(materia).nivel === 'reprovado',
      }),
    }))
    .filter((item) => item.media !== null)
  const mediaGeral = notas.length
    ? Math.round(
        (notas.reduce((soma, item) => soma + item.media, 0) / notas.length) *
          10,
      ) / 10
    : null
  const melhorNota = [...notas].sort((a, b) => b.media - a.media)[0] ?? null

  const perfil = escolherPerfil({
    total,
    concluidas: concluidas.length,
    pontualidade,
    naUltimaHora,
    comData: comData.length,
    naoRealizadas,
    apertos,
  })

  return {
    tipo,
    materias: materias.length,
    total,
    concluidas: concluidas.length,
    naoRealizadas,
    provas,
    pontualidade,
    naUltimaHora,
    campea,
    semanaPuxada,
    diaCorrido,
    horasDeFalta: doMes ? null : horasDeFalta,
    semFaltas,
    maisFaltas,
    mediaGeral,
    melhorNota,
    perfil,
  }
}

/** "16/11" */
export function diaEMes(data) {
  return `${String(data.getDate()).padStart(2, '0')}/${String(
    data.getMonth() + 1,
  ).padStart(2, '0')}`
}

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

/** "Novembro de 2026" */
export function nomeDoMes({ ano, mes }) {
  const nome = MESES[mes]

  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)} de ${ano}`
}

/** As tarefas com prazo num mês (`mes` de 0 a 11). */
export function tarefasDoMes(tarefas, { ano, mes }) {
  return tarefas.filter((tarefa) => {
    const prazo = new Date(tarefa.prazo)

    return prazo.getFullYear() === ano && prazo.getMonth() === mes
  })
}

/**
 * O semestre acabou quando já passou o último prazo das tarefas dele (mesmo
 * que nem tudo tenha sido feito). Sem tarefas, ainda não acabou.
 */
export function semestreFinalizado(tarefas, agora = new Date()) {
  const prazos = tarefas
    .map((tarefa) => new Date(tarefa.prazo).getTime())
    .filter(Number.isFinite)

  return prazos.length > 0 && agora.getTime() > Math.max(...prazos)
}

/**
 * Os meses do semestre que já têm retrospectiva: do mês do primeiro prazo
 * até o mês de hoje (o mais recente primeiro). O de agora vem marcado.
 */
export function mesesDoSemestre(tarefas, agora = new Date()) {
  const prazos = tarefas
    .map((tarefa) => new Date(tarefa.prazo))
    .filter((data) => Number.isFinite(data.getTime()))

  if (!prazos.length) return []

  const primeiro = new Date(Math.min(...prazos))
  const meses = []
  let ano = primeiro.getFullYear()
  let mes = primeiro.getMonth()

  while (
    ano < agora.getFullYear() ||
    (ano === agora.getFullYear() && mes <= agora.getMonth())
  ) {
    const atual = ano === agora.getFullYear() && mes === agora.getMonth()

    meses.unshift({ ano, mes, atual })
    mes += 1
    if (mes === 12) {
      mes = 0
      ano += 1
    }
  }

  return meses
}

/**
 * O mês cuja retrospectiva está "chegando": nos 3 últimos dias do mês, o
 * próprio mês; nos 5 primeiros do mês seguinte, o que acabou. Fora disso,
 * null (o botão fica só no ✨). Só vale para um mês da lista `meses`.
 */
export function mesEmDestaque(meses, agora = new Date()) {
  const ultimoDia = new Date(agora.getFullYear(), agora.getMonth() + 1, 0)
  const dia = agora.getDate()
  let alvo = null

  if (dia > ultimoDia.getDate() - 3) {
    alvo = { ano: agora.getFullYear(), mes: agora.getMonth() }
  } else if (dia <= 5) {
    const anterior = new Date(agora.getFullYear(), agora.getMonth() - 1, 1)

    alvo = { ano: anterior.getFullYear(), mes: anterior.getMonth() }
  }

  return (
    (alvo &&
      meses.find((mes) => mes.ano === alvo.ano && mes.mes === alvo.mes)) ??
    null
  )
}

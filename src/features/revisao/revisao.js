import { ehConcluida, ehNaoRealizada } from '../agenda/agendaUtils'
import { ehProva } from '../inicio/provas'

/** Quanto tempo por dia para revisar (minutos). */
export const MINUTOS_POR_DIA = [30, 45, 60, 90, 120]
/** Com quantos dias de antecedência a revisão começa. */
export const DIAS_ANTES = [3, 5, 7]
/** A menor fatia de revisão (minutos). */
const FATIA = 15
/** Abaixo disso do ideal, a prova fica "apertada". */
const POUCO = 0.75

function diaSemHora(data) {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate())
}

export function chaveDoDia(data) {
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')

  return `${data.getFullYear()}-${mes}-${dia}`
}

const somarDias = (data, dias) =>
  new Date(data.getFullYear(), data.getMonth(), data.getDate() + dias)

/** "1 h 30", "45 min". */
export function formatarMinutos(minutos) {
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60

  if (!horas) return `${resto} min`
  return resto ? `${horas} h ${resto}` : `${horas} h`
}

/**
 * Plano de revisão das provas que vêm por aí. Cada prova ganha os dias
 * antes dela (até `diasAntes`, a partir de hoje, sem contar o dia da prova).
 * O tempo de cada dia (`minutosPorDia`) é dividido entre as provas que
 * querem aquele dia, em fatias de 15 min; quando sobra fatia, vai para a
 * prova mais próxima. Devolve:
 * - `sessoes`: { id, chave, dia, prova, materia, minutos }, por dia;
 * - `apertos`: provas que ficaram com pouco tempo por dividirem os dias com
 *   outras (com quem dividiram), para o aviso de semana apertada.
 */
export function planejarRevisoes({
  tarefas = [],
  materias = [],
  agora = new Date(),
  minutosPorDia = 60,
  diasAntes = 5,
}) {
  const hoje = diaSemHora(agora)
  const materiaDe = (id) => materias.find((materia) => materia.id === id)
  const provas = tarefas
    .filter(
      (tarefa) =>
        ehProva(tarefa) &&
        tarefa.prazo &&
        !ehConcluida(tarefa.status) &&
        !ehNaoRealizada(tarefa.status) &&
        !materiaDe(tarefa.materiaId)?.finalizada &&
        diaSemHora(new Date(tarefa.prazo)) > hoje,
    )
    .sort((a, b) => new Date(a.prazo) - new Date(b.prazo))
    .map((prova) => {
      const dia = diaSemHora(new Date(prova.prazo))
      const inicio = somarDias(dia, -diasAntes)

      return {
        prova,
        materia: materiaDe(prova.materiaId) ?? null,
        de: inicio < hoje ? hoje : inicio,
        ate: somarDias(dia, -1),
        recebidos: 0,
        dividiuCom: new Set(),
      }
    })

  const sessoes = []

  if (!provas.length) return { sessoes, apertos: [] }

  const ultimoDia = provas.at(-1).ate

  for (let dia = hoje; dia <= ultimoDia; dia = somarDias(dia, 1)) {
    const querem = provas.filter((item) => item.de <= dia && dia <= item.ate)

    if (!querem.length) continue

    const fatias = Math.floor(minutosPorDia / FATIA)
    const porProva = Math.floor(fatias / querem.length)
    let sobra = fatias - porProva * querem.length

    querem.forEach((item) => {
      const minhas = porProva + (sobra > 0 ? 1 : 0)

      if (sobra > 0) sobra -= 1
      for (const outro of querem) {
        if (outro !== item) item.dividiuCom.add(outro)
      }
      if (!minhas) return

      const minutos = minhas * FATIA

      item.recebidos += minutos
      sessoes.push({
        id: `${item.prova.id}-${chaveDoDia(dia)}`,
        chave: chaveDoDia(dia),
        dia,
        prova: item.prova,
        materia: item.materia,
        minutos,
      })
    })
  }

  const apertos = provas
    .filter((item) => {
      const diasDela = Math.round((item.ate - item.de) / 86400000) + 1
      const ideal = Math.max(0, diasDela) * minutosPorDia

      return item.dividiuCom.size > 0 && item.recebidos < ideal * POUCO
    })
    .map((item) => ({
      prova: item.prova,
      materia: item.materia,
      minutos: item.recebidos,
      com: [...item.dividiuCom].map((outro) => outro.prova),
    }))

  return { sessoes, apertos }
}

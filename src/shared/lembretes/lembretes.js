import {
  ehConcluida,
  ehNaoRealizada,
  formatarHora,
} from '../../features/agenda/agendaUtils'
import { situacaoDasFaltas } from '../../features/faltas/faltas'
import { ehProva } from '../../features/inicio/provas'
import { formatarMinutos } from '../../features/revisao/revisao'

const HORA = 60 * 60 * 1000
/** Quantos avisos no máximo de uma vez (o resto vem na próxima olhada). */
const DE_UMA_VEZ = 3

const mesmoDia = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate()

const chave = (data) =>
  `${data.getFullYear()}-${data.getMonth() + 1}-${data.getDate()}`

/** "2 h", "40 min". */
function quantoFalta(milissegundos) {
  const minutos = Math.max(1, Math.round(milissegundos / 60000))

  return minutos >= 60 ? `${Math.round(minutos / 60)} h` : `${minutos} min`
}

/**
 * Os avisos que já deviam ter saído e ainda não saíram (`enviados` guarda os
 * ids dos que saíram). Cada aviso tem `id` (único, para não repetir),
 * `titulo`, `corpo` e `url` (a tela que abre ao clicar):
 * - entrega que vence hoje (a partir das 8 h);
 * - entrega que vence nas próximas 3 horas;
 * - prova amanhã (a partir do meio-dia da véspera);
 * - matéria a um encontro do limite de faltas (ou que passou dele);
 * - revisões de hoje ainda não feitas (a partir das 9 h).
 * Matérias finalizadas ficam de fora.
 */
export function avisosParaAgora({
  tarefas = [],
  materias = [],
  revisoesDeHoje = [],
  agora = new Date(),
  enviados = new Set(),
}) {
  const ativas = materias.filter((materia) => !materia.finalizada)
  const nomeDa = (id) => ativas.find((materia) => materia.id === id)?.nome
  const pendentes = tarefas.filter(
    (tarefa) =>
      tarefa.prazo &&
      nomeDa(tarefa.materiaId) &&
      !ehConcluida(tarefa.status) &&
      !ehNaoRealizada(tarefa.status),
  )
  const amanha = new Date(
    agora.getFullYear(),
    agora.getMonth(),
    agora.getDate() + 1,
  )
  const avisos = []

  for (const tarefa of pendentes) {
    const prazo = new Date(tarefa.prazo)
    const falta = prazo - agora
    const materia = nomeDa(tarefa.materiaId)

    if (falta <= 0) continue

    if (falta <= 3 * HORA) {
      avisos.push({
        id: `perto-${tarefa.id}`,
        titulo: `Faltam ${quantoFalta(falta)}: ${tarefa.titulo}`,
        corpo: `${materia} · até ${formatarHora(tarefa.prazo)}`,
        url: '#/post-it',
      })
    } else if (mesmoDia(prazo, agora) && agora.getHours() >= 8) {
      avisos.push({
        id: `hoje-${tarefa.id}-${chave(agora)}`,
        titulo: `${ehProva(tarefa) ? 'Prova hoje' : 'Vence hoje'}: ${tarefa.titulo}`,
        corpo: `${materia} · até ${formatarHora(tarefa.prazo)}`,
        url: '#/post-it',
      })
    }

    if (ehProva(tarefa) && mesmoDia(prazo, amanha) && agora.getHours() >= 12) {
      avisos.push({
        id: `vespera-${tarefa.id}`,
        titulo: `Prova amanhã: ${tarefa.titulo}`,
        corpo: `${materia} · ${formatarHora(tarefa.prazo)}. Boa revisão!`,
        url: '#/dashboard',
      })
    }
  }

  for (const materia of ativas) {
    const { nivel, faltas } = situacaoDasFaltas(materia)

    if (nivel === 'perigo' || nivel === 'reprovado') {
      avisos.push({
        id: `faltas-${materia.id}-${faltas}`,
        titulo:
          nivel === 'perigo'
            ? 'Cuidado com as faltas'
            : 'Passou do limite de faltas',
        corpo:
          nivel === 'perigo'
            ? `${materia.nome}: só pode faltar mais 1 encontro.`
            : `${materia.nome}: as faltas passaram de 25%.`,
        url: `#/materias/${materia.id}`,
      })
    }
  }

  if (revisoesDeHoje.length && agora.getHours() >= 9) {
    const minutos = revisoesDeHoje.reduce(
      (soma, sessao) => soma + sessao.minutos,
      0,
    )

    avisos.push({
      id: `revisao-${chave(agora)}`,
      titulo: `Revisão de hoje: ${formatarMinutos(minutos)}`,
      corpo: revisoesDeHoje
        .map(
          (sessao) => `${sessao.prova.titulo} (${sessao.materia?.nome ?? ''})`,
        )
        .join(', '),
      url: '#/agenda',
    })
  }

  return avisos.filter((aviso) => !enviados.has(aviso.id)).slice(0, DE_UMA_VEZ)
}

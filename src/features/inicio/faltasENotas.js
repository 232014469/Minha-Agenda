import { ehAvaliativa } from '../../shared/avaliativa'
import { ehConcluida, ehNaoRealizada } from '../agenda/agendaUtils'
import { situacaoDasFaltas } from '../faltas/faltas'
import { MEDIA_PARA_PASSAR, calcularNotas, formatarNota } from '../notas/notas'

/** Acima disso no que falta, a nota fica difícil de alcançar. */
export const NOTA_DIFICIL = 8

/**
 * Tudo o que o painel de faltas e notas mostra:
 * - `linhas`: cada matéria com a situação das faltas, a conta das notas e
 *   a próxima avaliação pendente;
 * - `numeros`: horas de falta no semestre, encontros que ainda dá para
 *   faltar (somando todas) e quantas matérias estão em risco;
 * - `avisos`: limite de faltas perto do fim ou estourado, nota que não chega
 *   mais à média e nota difícil de alcançar, das mais sérias às mais leves.
 */
export function faltasENotas(materias, tarefas, agora = new Date()) {
  const linhas = materias.map((materia) => {
    const faltas = situacaoDasFaltas(materia)
    const notas = calcularNotas(materia, tarefas, {
      reprovadoPorFalta: faltas.nivel === 'reprovado',
    })
    const proximaAvaliacao =
      tarefas
        .filter(
          (tarefa) =>
            tarefa.materiaId === materia.id &&
            ehAvaliativa(tarefa) &&
            tarefa.prazo &&
            !ehConcluida(tarefa.status) &&
            !ehNaoRealizada(tarefa.status) &&
            new Date(tarefa.prazo) >= agora,
        )
        .sort((a, b) => new Date(a.prazo) - new Date(b.prazo))[0] ?? null
    const risco =
      faltas.nivel === 'perigo' ||
      faltas.nivel === 'reprovado' ||
      notas.situacao === 'impossivel'

    return { materia, faltas, notas, proximaAvaliacao, risco }
  })

  const avisos = []

  for (const { materia, faltas, notas } of linhas) {
    if (faltas.nivel === 'reprovado') {
      avisos.push({
        gravidade: 3,
        tipo: 'faltas',
        materia,
        texto: `${materia.nome}: passou do limite de faltas (${faltas.faltas} de ${faltas.limite} h)`,
      })
    } else if (faltas.nivel === 'perigo') {
      avisos.push({
        gravidade: 2,
        tipo: 'faltas',
        materia,
        texto:
          faltas.restamEncontros === 0
            ? `${materia.nome}: não pode faltar mais`
            : `${materia.nome}: só pode faltar mais 1 encontro`,
      })
    }

    if (notas.situacao === 'impossivel') {
      avisos.push({
        gravidade: 2,
        tipo: 'notas',
        materia,
        texto: `${materia.nome}: a média não chega mais a ${formatarNota(MEDIA_PARA_PASSAR)}`,
      })
    } else if (notas.situacao === 'precisa' && notas.precisa >= NOTA_DIFICIL) {
      avisos.push({
        gravidade: 1,
        tipo: 'notas',
        materia,
        texto: `${materia.nome}: precisa de ${formatarNota(notas.precisa)} no que falta`,
      })
    }
  }

  avisos.sort((a, b) => b.gravidade - a.gravidade)

  return {
    linhas,
    avisos,
    numeros: {
      horas: linhas.reduce((total, linha) => total + linha.faltas.faltas, 0),
      restam: linhas.reduce(
        (total, linha) =>
          total +
          (linha.faltas.nivel === 'reprovado'
            ? 0
            : linha.faltas.restamEncontros),
        0,
      ),
      emRisco: linhas.filter((linha) => linha.risco).length,
    },
  }
}

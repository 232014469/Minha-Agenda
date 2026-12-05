import { DISCIPLINAS } from './dadosFluxograma'

/** Menções que aprovam na UnB. */
export const MENCOES_QUE_APROVAM = ['SS', 'MS', 'MM']
/** Todas as menções finais, da maior para a menor. */
export const MENCOES_FINAIS = ['SS', 'MS', 'MM', 'MI', 'II', 'SR']

const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

/**
 * Onde a matéria está agora:
 * - 'cursando': as aulas ainda não acabaram (não foi finalizada);
 * - 'aguardando': finalizada, esperando a menção final;
 * - 'aprovada' ou 'reprovada': finalizada, com a menção lançada.
 * Finalizada é sempre "cursada", passando ou não.
 */
export function situacaoDaMateria(materia) {
  const finalizada = materia?.finalizada

  if (!finalizada) return 'cursando'
  if (!finalizada.mencao) return 'aguardando'

  return MENCOES_QUE_APROVAM.includes(finalizada.mencao)
    ? 'aprovada'
    : 'reprovada'
}

export const ehFinalizada = (materia) => Boolean(materia?.finalizada)

/** A disciplina do fluxograma do curso que é esta matéria (código ou nome). */
export function disciplinaDaMateria(materia) {
  const nome = normalizar(materia?.nome)

  return (
    DISCIPLINAS.find(
      (disciplina) =>
        disciplina.codigo &&
        (disciplina.codigo === materia?.codigo ||
          normalizar(disciplina.nome) === nome),
    ) ?? null
  )
}

/** "Cursada · MS", "Cursada · aguardando menção"... */
export function rotuloDaSituacao(materia) {
  const situacao = situacaoDaMateria(materia)

  if (situacao === 'cursando') return 'Cursando'
  if (situacao === 'aguardando') return 'Cursada · aguardando menção'

  return `Cursada · ${materia.finalizada.mencao}`
}

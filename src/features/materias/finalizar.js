import { EQUIVALENCIAS } from '../../config/curso'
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

/** Não conta para nenhuma disciplina do fluxograma (escolhido à mão). */
export const SEM_EQUIVALENCIA = 'nenhuma'

/**
 * A disciplina do fluxograma que a matéria é (pelo código ou pelo nome) ou
 * que ela cumpre por equivalência (tabela EQUIVALENCIAS do curso).
 */
export function disciplinaAutomatica(materia) {
  const nome = normalizar(materia?.nome)
  const codigo = materia?.codigo

  const propria = DISCIPLINAS.find(
    (disciplina) =>
      disciplina.codigo &&
      (disciplina.codigo === codigo || normalizar(disciplina.nome) === nome),
  )

  if (propria) return { disciplina: propria, equivalencia: false }

  for (const [alvo, lista] of Object.entries(EQUIVALENCIAS)) {
    const bate = lista.some(
      (item) =>
        (codigo && item.codigo === codigo) || normalizar(item.nome) === nome,
    )
    const disciplina = DISCIPLINAS.find((cada) => cada.id === alvo)

    if (bate && disciplina) return { disciplina, equivalencia: true }
  }

  return null
}

/**
 * A disciplina do fluxograma que a matéria cumpre: a escolhida à mão na
 * página da matéria (`equivaleA`), ou a automática. `equivalencia` diz se
 * ela vale por outra (não é a própria disciplina).
 */
export function vinculoDaMateria(materia) {
  const escolhida = materia?.equivaleA

  if (escolhida === SEM_EQUIVALENCIA) return null
  if (escolhida) {
    const disciplina = DISCIPLINAS.find((cada) => cada.id === escolhida)

    if (disciplina) {
      const automatica = disciplinaAutomatica(materia)

      return {
        disciplina,
        equivalencia:
          automatica?.disciplina.id !== disciplina.id ||
          automatica.equivalencia,
      }
    }
  }

  return disciplinaAutomatica(materia)
}

/** A disciplina do fluxograma que a matéria cumpre (ou null). */
export function disciplinaDaMateria(materia) {
  return vinculoDaMateria(materia)?.disciplina ?? null
}

/**
 * Códigos que a matéria cumpre quando aprovada: o dela e o da disciplina
 * que ela vale (por equivalência).
 */
export function codigosQueCumpre(materia) {
  return [materia?.codigo, disciplinaDaMateria(materia)?.codigo].filter(Boolean)
}

/** "Cursada · MS", "Cursada · aguardando menção"... */
export function rotuloDaSituacao(materia) {
  const situacao = situacaoDaMateria(materia)

  if (situacao === 'cursando') return 'Cursando'
  if (situacao === 'aguardando') return 'Cursada · aguardando menção'

  return `Cursada · ${materia.finalizada.mencao}`
}

import { vivos } from './grupo'
import {
  DIAS_POR_EXTENSO,
  mapaDoGrupo,
  melhoresHorarios,
} from './horariosLivres'

/**
 * Enquetes nos recados: o recado ganha `enquete: { opcoes: [{ id, texto }],
 * varias }` e cada pessoa tem um voto por enquete, numa lista à parte
 * (`votos`, id = recado~membro), para dois votos ao mesmo tempo não se
 * atropelarem.
 */

export const MAXIMO_DE_OPCOES = 8

export const idDoVoto = (recadoId, membroId) => `${recadoId}~${membroId}`

/**
 * O resultado: cada opção com quem votou e a porcentagem (sobre quem
 * votou), quantos votaram e o meu voto.
 */
export function resultadoDaEnquete(recado, votos, eu) {
  const daEnquete = vivos(votos).filter(
    (voto) => voto.recado === recado.id && voto.opcoes.length,
  )
  const validas = new Set(recado.enquete.opcoes.map((opcao) => opcao.id))
  const votantes = daEnquete.filter((voto) =>
    voto.opcoes.some((id) => validas.has(id)),
  )

  return {
    votaram: votantes.length,
    meu: daEnquete.find((voto) => voto.membro === eu)?.opcoes ?? [],
    opcoes: recado.enquete.opcoes.map((opcao) => {
      const ids = votantes
        .filter((voto) => voto.opcoes.includes(opcao.id))
        .map((voto) => voto.membro)

      return {
        ...opcao,
        ids,
        porcento: votantes.length
          ? Math.round((ids.length / votantes.length) * 100)
          : 0,
      }
    }),
  }
}

/**
 * O meu voto depois de tocar numa opção: escolhe (ou troca, se for uma
 * só); tocar de novo na escolhida tira.
 */
export function votar(recado, votos, eu, opcaoId) {
  const atual =
    vivos(votos).find((voto) => voto.recado === recado.id && voto.membro === eu)
      ?.opcoes ?? []
  const opcoes = atual.includes(opcaoId)
    ? atual.filter((id) => id !== opcaoId)
    : recado.enquete.varias
      ? [...atual, opcaoId]
      : [opcaoId]

  return { id: idDoVoto(recado.id, eu), recado: recado.id, membro: eu, opcoes }
}

/**
 * Opções prontas com os melhores horários do grupo (da disponibilidade).
 * Um bloco comprido (a tarde toda livre) vira opções de 2 horas, para a
 * enquete ter escolhas de verdade.
 */
export function opcoesDeHorario(grupo, quantos = 4) {
  const blocos = melhoresHorarios(
    mapaDoGrupo(grupo.disponibilidade ?? [], grupo.membros ?? []),
    { duracao: 2, quantos },
  )
  const opcoes = []

  for (const bloco of blocos) {
    for (
      let inicio = bloco.inicio;
      inicio + 2 <= bloco.inicio + bloco.horas && opcoes.length < quantos;
      inicio += 2
    ) {
      opcoes.push(`${DIAS_POR_EXTENSO[bloco.dia]}, ${inicio}h–${inicio + 2}h`)
    }
  }

  return opcoes
}

/** A enquete em edição no formato do recado (sem as opções vazias). */
export function enqueteParaSalvar(enquete) {
  if (!enquete) return undefined

  const opcoes = enquete.opcoes
    .map((opcao) => ({ ...opcao, texto: opcao.texto.trim() }))
    .filter((opcao) => opcao.texto)

  return opcoes.length >= 2
    ? { opcoes, ...(enquete.varias && { varias: true }) }
    : undefined
}

/** Marcou "enquete" mas ainda não tem 2 opções escritas. */
export const enqueteIncompleta = (enquete) =>
  Boolean(enquete) && !enqueteParaSalvar(enquete)

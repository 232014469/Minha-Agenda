import { useMemo } from 'react'
import { useDados } from '../../dados/useDados'
import { chaveDoDia } from '../agenda/agendaUtils'
import { guardarItem, vivos } from './grupo'
import { alterarGrupo, useMeusGrupos } from './meusGrupos'

/**
 * O que dos grupos vai para a Agenda: as tarefas do quadro com prazo que são
 * minhas e ainda não foram feitas.
 * Devolve um Map do dia ("AAAA-MM-DD") para
 * `[{ id, titulo, grupo, cor, tipo: 'prazo' | 'tarefa', data }]` (`cor`: a
 * da matéria ligada ao grupo, ou null).
 */
export function compromissosDosGrupos(grupos, materias = []) {
  const porDia = new Map()
  const por = (data, item) => {
    const quando = new Date(data)

    if (Number.isNaN(quando.getTime())) return

    const chave = chaveDoDia(quando)

    if (!porDia.has(chave)) porDia.set(chave, [])
    porDia.get(chave).push({ ...item, data: quando })
  }

  for (const { codigo, membroId, grupo, materiaId } of grupos) {
    const cor = materiaId
      ? (materias.find((materia) => String(materia.id) === materiaId)?.cor ??
        null)
      : null

    for (const cartao of vivos(grupo.cartoes)) {
      if (
        cartao.prazo &&
        cartao.coluna !== 'feito' &&
        cartao.responsaveis.includes(membroId)
      ) {
        por(cartao.prazo, {
          id: `${codigo}-${cartao.id}`,
          titulo: cartao.titulo,
          grupo: grupo.nome,
          cor,
          tipo: 'tarefa',
        })
      }
    }
  }

  return porDia
}

export function useCompromissosDosGrupos() {
  const grupos = useGruposDoSemestre()
  const { todos } = useDados()

  return useMemo(
    () => compromissosDosGrupos(grupos, todos.materias),
    [grupos, todos.materias],
  )
}

/**
 * As tarefas dos grupos que são minhas, para o meu mural de Post it:
 * `[{ chave, codigo, grupoNome, materiaId, cartao }]` (`materiaId`: a matéria
 * ligada ao grupo, em texto, ou null). Entram também as feitas (vão para
 * Concluídas) e as subtarefas.
 */
export function minhasTarefasDosGrupos(grupos) {
  return grupos.flatMap(({ codigo, membroId, grupo, materiaId }) =>
    vivos(grupo.cartoes)
      .filter((cartao) => cartao.responsaveis.includes(membroId))
      .map((cartao) => ({
        chave: `${codigo}:${cartao.id}`,
        codigo,
        grupoNome: grupo.nome,
        materiaId: materiaId ?? null,
        cartao,
      })),
  )
}

/**
 * Tira os grupos (ou as tarefas de grupo) ligados a uma matéria de outro
 * semestre: o grupo
 * fica no semestre da matéria e, terminado esse semestre, não aparece no
 * mural do seguinte. Grupo sem matéria ligada (ou ligado a uma matéria que
 * não existe mais) continua aparecendo.
 */
export function soDoSemestre(itens, materiasDoSemestre, todasAsMaterias) {
  const tem = (lista, id) => lista.some((materia) => String(materia.id) === id)

  return itens.filter(
    (item) =>
      item.materiaId === null ||
      tem(materiasDoSemestre, item.materiaId) ||
      !tem(todasAsMaterias, item.materiaId),
  )
}

/**
 * Os meus grupos do semestre escolhido: o grupo ligado a uma matéria acaba
 * junto com ela e só aparece no semestre dela (na Comunidade, no Post it, na
 * Agenda e no número de novidades do menu).
 */
export function useGruposDoSemestre() {
  const grupos = useMeusGrupos()
  const { materias, todos } = useDados()

  return useMemo(
    () => soDoSemestre(grupos, materias, todos.materias),
    [grupos, materias, todos.materias],
  )
}

/** Quantas novidades há nos grupos do semestre (para o menu). */
export function useNovidadesDoSemestre() {
  return useGruposDoSemestre().reduce((soma, item) => soma + item.novidades, 0)
}

/**
 * Concluir (ou voltar a fazer) pelo mural pessoal muda a tarefa no grupo:
 * vai para o Feito do quadro (ou volta para o A fazer).
 */
export function concluirNoGrupo(codigo, cartaoId, feita) {
  alterarGrupo(codigo, (atual) => {
    const cartao = vivos(atual.cartoes).find((item) => item.id === cartaoId)

    if (!cartao || (cartao.coluna === 'feito') === feita) return atual

    return guardarItem(atual, 'cartoes', {
      ...cartao,
      coluna: feita ? 'feito' : 'afazer',
    })
  })
}

import { useMemo } from 'react'
import { useDados } from '../../dados/useDados'
import { chaveDoDia } from '../agenda/agendaUtils'
import { vivos } from './grupo'
import { useMeusGrupos } from './meusGrupos'

/**
 * O que dos grupos vai para a Agenda: os prazos combinados (de todos) e as
 * tarefas do quadro com prazo que são minhas e ainda não foram feitas.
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

    for (const prazo of vivos(grupo.prazos)) {
      por(prazo.data, {
        id: `${codigo}-${prazo.id}`,
        titulo: prazo.titulo,
        grupo: grupo.nome,
        cor,
        tipo: 'prazo',
      })
    }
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
  const grupos = useMeusGrupos()
  const { todos } = useDados()

  return useMemo(
    () => compromissosDosGrupos(grupos, todos.materias),
    [grupos, todos.materias],
  )
}

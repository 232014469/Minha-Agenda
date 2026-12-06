import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { useDados } from '../../dados/useDados'
import { usePreferencias } from '../../shared/preferencias'
import {
  EVENTO_EXTRAS_RECEBIDOS,
  ITENS_EXTRAS,
  marcarExtra,
} from '../../sync/extras'
import { chaveDoDia, planejarRevisoes } from './revisao'

const CHAVE = ITENS_EXTRAS.revisoes
/** Quantas revisões feitas ficam guardadas (as mais antigas saem). */
const GUARDADAS = 300
const ouvintes = new Set()
let feitas = lerFeitas()

function lerFeitas() {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE) ?? '[]')

    return new Set(
      Array.isArray(lista) ? lista.filter((id) => typeof id === 'string') : [],
    )
  } catch {
    return new Set()
  }
}

function avisar() {
  for (const ouvinte of ouvintes) ouvinte()
}

/** Marca (ou desmarca) uma sessão de revisão como feita. Vai na sincronização. */
export function alternarRevisaoFeita(id) {
  const novas = new Set(feitas)

  if (novas.has(id)) novas.delete(id)
  else novas.add(id)

  feitas = novas
  try {
    localStorage.setItem(CHAVE, JSON.stringify([...novas].slice(-GUARDADAS)))
    marcarExtra('revisoes')
  } catch {
    // Sem armazenamento: vale só até fechar a página.
  }
  avisar()
}

/** Relê do armazenamento (testes, ou quando chega de outro aparelho). */
export function recarregarRevisoes() {
  feitas = lerFeitas()
  avisar()
}

if (typeof window !== 'undefined') {
  window.addEventListener(EVENTO_EXTRAS_RECEBIDOS, (evento) => {
    if (evento.detail?.includes('revisoes')) recarregarRevisoes()
  })
}

function assinar(ouvinte) {
  ouvintes.add(ouvinte)

  return () => ouvintes.delete(ouvinte)
}

/**
 * O plano de revisão de agora (de todas as matérias, com as escolhas das
 * Configurações), as revisões já feitas e as de hoje. Desligado nas
 * Configurações, não há sessões.
 */
export function useRevisoes() {
  const { revisao, revisaoMinutos, revisaoDias } = usePreferencias()
  const { todos } = useDados()
  const feitasAgora = useSyncExternalStore(assinar, () => feitas)
  const hoje = chaveDoDia(new Date())

  const plano = useMemo(
    () =>
      revisao
        ? planejarRevisoes({
            tarefas: todos.tarefas,
            materias: todos.materias,
            minutosPorDia: revisaoMinutos,
            diasAntes: revisaoDias,
          })
        : { sessoes: [], apertos: [] },
    // `hoje` faz o plano andar quando vira o dia
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [revisao, revisaoMinutos, revisaoDias, todos.tarefas, todos.materias, hoje],
  )

  const porDia = useMemo(() => {
    const mapa = new Map()

    for (const sessao of plano.sessoes) {
      if (!mapa.has(sessao.chave)) mapa.set(sessao.chave, [])
      mapa.get(sessao.chave).push(sessao)
    }

    return mapa
  }, [plano])

  const deHoje = useMemo(() => porDia.get(hoje) ?? [], [porDia, hoje])
  const faltamHoje = useMemo(
    () => deHoje.filter((sessao) => !feitasAgora.has(sessao.id)),
    [deHoje, feitasAgora],
  )
  const feita = useCallback(
    (sessao) => feitasAgora.has(sessao.id),
    [feitasAgora],
  )

  return {
    ativo: revisao,
    sessoes: plano.sessoes,
    apertos: plano.apertos,
    porDia,
    deHoje,
    faltamHoje,
    feita,
    alternar: alternarRevisaoFeita,
  }
}

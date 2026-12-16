import { useSyncExternalStore } from 'react'
import {
  EVENTO_EXTRAS_RECEBIDOS,
  ITENS_EXTRAS,
  marcarExtra,
} from '../../sync/extras'
import { estadoVazio, validarEstudo } from './estudo'

/**
 * O modo estudo fica guardado à parte das matérias da faculdade (um extra,
 * que vai na sincronização). Quem muda chama `alterarEstudo(estado => novo)`;
 * as telas leem com `useEstudo()`.
 */
const CHAVE = ITENS_EXTRAS.estudo
/** O limite de um extra na sincronização é 50 mil letras: sobra folga. */
const TAMANHO_MAXIMO = 45_000
const ouvintes = new Set()
let atual = ler()

function ler() {
  try {
    const guardado = localStorage.getItem(CHAVE)

    return guardado ? validarEstudo(JSON.parse(guardado)) : estadoVazio()
  } catch {
    return estadoVazio()
  }
}

function avisar() {
  for (const ouvinte of ouvintes) ouvinte()
}

/** O texto guardado, tirando as notas mais antigas se passar do limite. */
export function textoParaGuardar(estado) {
  let guardar = estado
  let texto = JSON.stringify(guardar)

  while (texto.length > TAMANHO_MAXIMO && guardar.notas.length) {
    guardar = {
      ...guardar,
      notas: guardar.notas.slice(Math.ceil(guardar.notas.length / 10)),
    }
    texto = JSON.stringify(guardar)
  }

  return texto
}

export function lerEstudo() {
  return atual
}

/** Muda o estado do modo estudo; `mudar` recebe o atual e devolve o novo. */
export function alterarEstudo(mudar) {
  const novo = validarEstudo(mudar(atual))

  atual = novo
  try {
    localStorage.setItem(CHAVE, textoParaGuardar(novo))
    marcarExtra('estudo')
  } catch {
    // Sem armazenamento: vale só até fechar a página.
  }
  avisar()
}

/** Relê do armazenamento (testes, ou quando chega de outro aparelho). */
export function recarregarEstudo() {
  atual = ler()
  avisar()
}

if (typeof window !== 'undefined') {
  window.addEventListener(EVENTO_EXTRAS_RECEBIDOS, (evento) => {
    if (evento.detail?.includes('estudo')) recarregarEstudo()
  })
}

function assinar(ouvinte) {
  ouvintes.add(ouvinte)

  return () => ouvintes.delete(ouvinte)
}

export function useEstudo() {
  return useSyncExternalStore(assinar, lerEstudo)
}

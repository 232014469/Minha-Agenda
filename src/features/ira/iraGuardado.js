import { useEffect, useState } from 'react'
import {
  EVENTO_EXTRAS_RECEBIDOS,
  ITENS_EXTRAS,
  marcarExtra,
} from '../../sync/extras'
import { validarResumo } from './ira'

const CHAVE = ITENS_EXTRAS.ira
const EVENTO = 'my-study:ira'

export function lerResumoDoIRA() {
  try {
    return validarResumo(JSON.parse(localStorage.getItem(CHAVE) ?? 'null'))
  } catch {
    return null
  }
}

/** Guarda o resumo lido do histórico e avisa a sincronização. */
export function guardarResumoDoIRA(resumo) {
  const valido = validarResumo(resumo)

  if (!valido) return

  const texto = JSON.stringify(valido)

  try {
    if (localStorage.getItem(CHAVE) === texto) return
    localStorage.setItem(CHAVE, texto)
    marcarExtra('ira')
    window.dispatchEvent(new Event(EVENTO))
  } catch {
    // Sem armazenamento: o IRA vale só até fechar a página.
  }
}

/** O resumo do IRA, relido quando muda aqui ou chega de outro aparelho. */
export function useResumoDoIRA() {
  const [resumo, setResumo] = useState(lerResumoDoIRA)

  useEffect(() => {
    const reler = () => setResumo(lerResumoDoIRA())

    window.addEventListener(EVENTO, reler)
    window.addEventListener(EVENTO_EXTRAS_RECEBIDOS, reler)

    return () => {
      window.removeEventListener(EVENTO, reler)
      window.removeEventListener(EVENTO_EXTRAS_RECEBIDOS, reler)
    }
  }, [])

  return resumo
}

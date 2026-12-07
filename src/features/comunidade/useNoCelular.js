import { useSyncExternalStore } from 'react'

// Celular: tela estreita ou só toque (sem mouse)
const CONSULTA = '(max-width: 700px), (hover: none) and (pointer: coarse)'

function consulta() {
  return typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia(CONSULTA)
    : null
}

function assinar(avisar) {
  const lista = consulta()

  lista?.addEventListener?.('change', avisar)

  return () => lista?.removeEventListener?.('change', avisar)
}

/** Se está num celular (sem matchMedia, como nos testes: não). */
export function useNoCelular() {
  return useSyncExternalStore(
    assinar,
    () => Boolean(consulta()?.matches),
    () => false,
  )
}

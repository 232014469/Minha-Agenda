import { useState } from 'react'
import { APP } from '../config/app'

const CHAVE = `${APP.chaveDosDados}.secoes-ocultas`

function lerOcultas() {
  try {
    const lidas = JSON.parse(localStorage.getItem(CHAVE) ?? '[]')

    return Array.isArray(lidas) ? lidas : []
  } catch {
    return []
  }
}

/**
 * Seção que dá para recolher (só a aparência, neste aparelho): fica
 * lembrado entre as visitas. Devolve `[oculta, alternar]`.
 */
export function useSecaoOculta(nome) {
  const [oculta, setOculta] = useState(() => lerOcultas().includes(nome))

  function alternar() {
    const nova = !oculta
    const outras = lerOcultas().filter((item) => item !== nome)

    try {
      localStorage.setItem(
        CHAVE,
        JSON.stringify(nova ? [...outras, nome] : outras),
      )
    } catch {
      // Sem armazenamento: vale até fechar a página.
    }
    setOculta(nova)
  }

  return [oculta, alternar]
}

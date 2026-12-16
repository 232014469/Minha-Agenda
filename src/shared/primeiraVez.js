import { APP } from '../config/app'

// Sinais de quem já usava o app antes de uma mudança de padrão: tem dados
// guardados ou já viu o tutorial
const SINAIS_DE_QUEM_JA_USAVA = [APP.chaveDosDados, 'wolf-study.tutorial-visto']

/**
 * Se este aparelho já tinha o app em uso. Serve para trocar um padrão (o
 * tema, o que fica no alto do menu...) só para quem chega agora, sem mudar
 * nada para quem já usava.
 */
export function jaUsavaOApp() {
  try {
    return SINAIS_DE_QUEM_JA_USAVA.some(
      (chave) => localStorage.getItem(chave) !== null,
    )
  } catch {
    return false
  }
}

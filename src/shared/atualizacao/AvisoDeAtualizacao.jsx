import { useEffect, useState } from 'react'
import { mudouDeVersao } from './versaoNova'
import './AvisoDeAtualizacao.css'

const A_CADA = 10 * 60 * 1000

/** O código que está rodando agora (o do index.html carregado). */
function scriptRodando() {
  return (
    document.querySelector('script[type="module"][src*="/assets/"]')?.src ??
    null
  )
}

/**
 * Avisa quando sai uma versão nova do app (só no site publicado): olha a
 * cada 10 minutos e sempre que a pessoa volta para o app.
 */
export default function AvisoDeAtualizacao() {
  const [temNova, setTemNova] = useState(false)

  useEffect(() => {
    const rodando = scriptRodando()

    if (!import.meta.env.PROD || !rodando) return undefined

    let parado = false

    async function conferir() {
      if (parado || document.visibilityState === 'hidden') return
      try {
        const resposta = await fetch(`./?versao=${Date.now()}`, {
          cache: 'no-store',
        })

        if (!resposta.ok) return
        if (mudouDeVersao(await resposta.text(), rodando) && !parado) {
          setTemNova(true)
        }
      } catch {
        // Sem internet: confere de novo depois
      }
    }

    const relogio = setInterval(conferir, A_CADA)

    document.addEventListener('visibilitychange', conferir)
    window.addEventListener('focus', conferir)

    return () => {
      parado = true
      clearInterval(relogio)
      document.removeEventListener('visibilitychange', conferir)
      window.removeEventListener('focus', conferir)
    }
  }, [])

  if (!temNova) return null

  return (
    <div className="aviso-atualizacao" role="status">
      <span>✨ Saiu uma versão nova do app.</span>
      <button type="button" onClick={() => window.location.reload()}>
        Atualizar
      </button>
    </div>
  )
}

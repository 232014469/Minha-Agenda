import { useEffect } from 'react'
import { APP } from '../../config/app'
import { useDados } from '../../dados/useDados'
import { useRevisoes } from '../../features/revisao/useRevisoes'
import { usePreferencias } from '../preferencias'
import { avisosParaAgora } from './lembretes'

const CHAVE = `${APP.chaveDosDados}.lembretes-enviados`
const A_CADA = 5 * 60 * 1000
const GUARDADOS = 300

/** Se este navegador mostra avisos e a pessoa já deixou. */
export const podeAvisar = () =>
  typeof window !== 'undefined' &&
  'Notification' in window &&
  Notification.permission === 'granted'

function lerEnviados() {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE) ?? '[]')

    return new Set(Array.isArray(lista) ? lista : [])
  } catch {
    return new Set()
  }
}

function guardarEnviados(enviados) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify([...enviados].slice(-GUARDADOS)))
  } catch {
    // Sem armazenamento: pode repetir um aviso, nada grave
  }
}

/**
 * Mostra um aviso do navegador. Pelo service worker (aparece mesmo com a
 * aba em segundo plano e abre a tela certa ao clicar); sem ele, direto.
 */
export async function mostrarAviso({ id, titulo, corpo, url = '#/dashboard' }) {
  if (!podeAvisar()) return false

  const opcoes = {
    body: corpo,
    tag: id,
    icon: './icone-192.png',
    badge: './icone-192.png',
    data: { url },
  }

  try {
    const registro = await navigator.serviceWorker?.getRegistration()

    if (registro) {
      await registro.showNotification(titulo, opcoes)
      return true
    }
  } catch {
    // Sem service worker (no `npm run dev`): vai direto
  }

  const aviso = new Notification(titulo, opcoes)

  aviso.onclick = () => {
    window.focus()
    window.location.hash = url.replace(/^#/, '')
    aviso.close()
  }

  return true
}

/**
 * Olha de 5 em 5 minutos (e ao voltar para a aba) se há algo para avisar:
 * entrega hoje ou daqui a pouco, prova amanhã, faltas no limite, revisão de
 * hoje. Só com os lembretes ligados nas Configurações e a permissão dada
 * neste aparelho. Funciona enquanto o app está aberto (mesmo em segundo
 * plano).
 */
export function useLembretes() {
  const { lembretes } = usePreferencias()
  const { todos } = useDados()
  const { faltamHoje } = useRevisoes()

  useEffect(() => {
    if (!lembretes) return undefined

    function olhar() {
      if (!podeAvisar()) return

      const enviados = lerEnviados()
      const avisos = avisosParaAgora({
        tarefas: todos.tarefas,
        materias: todos.materias,
        revisoesDeHoje: faltamHoje,
        agora: new Date(),
        enviados,
      })

      if (!avisos.length) return
      for (const aviso of avisos) {
        enviados.add(aviso.id)
        mostrarAviso(aviso)
      }
      guardarEnviados(enviados)
    }

    function aoVoltar() {
      if (document.visibilityState === 'visible') olhar()
    }

    olhar()
    const relogio = setInterval(olhar, A_CADA)

    document.addEventListener('visibilitychange', aoVoltar)

    return () => {
      clearInterval(relogio)
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [lembretes, todos, faltamHoje])
}

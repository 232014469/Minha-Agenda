import { useEffect } from 'react'
import '../../shared/secao.css'
import Backup from './Backup'
import EstudoELembretes from './EstudoELembretes'
import MascoteESons from './MascoteESons'
import ModoDeUso from './ModoDeUso'
import Sincronizacao from './Sincronizacao'
import Tema from './Tema'
import { EVENTO_TUTORIAL } from '../../shared/layout/tutorialPassos'
import { usePreferencias } from '../../shared/preferencias'
import './ConfiguracoesPage.css'

/**
 * Configurações num painel suspenso, aberto pela engrenagem do topo: tema,
 * sincronização e backup. Fecha no ×, no Esc ou clicando fora (ver o Layout).
 */
export default function ConfiguracoesPage({ aoFechar }) {
  // O tutorial mostra as telas da faculdade: no modo estudo, não aparece
  const { objetivo } = usePreferencias()
  useEffect(() => {
    if (!aoFechar) return undefined

    function tecla(evento) {
      if (evento.key === 'Escape') aoFechar()
    }

    document.addEventListener('keydown', tecla)

    return () => document.removeEventListener('keydown', tecla)
  }, [aoFechar])

  return (
    <div
      className="config-painel"
      id="config-painel"
      role="dialog"
      aria-labelledby="config-titulo"
    >
      <header className="config-painel-topo">
        <div>
          <h2 id="config-titulo">Configurações</h2>
          <p>
            Cor, modo escuro, mascote, outros aparelhos e cópias de segurança.
          </p>
        </div>
        {aoFechar && (
          <button
            type="button"
            className="config-fechar"
            aria-label="Fechar as configurações"
            onClick={aoFechar}
          >
            ×
          </button>
        )}
      </header>
      {objetivo !== 'estudo' && (
        <button
          type="button"
          className="config-tutorial"
          onClick={() => {
            aoFechar?.()
            window.dispatchEvent(new CustomEvent(EVENTO_TUTORIAL))
          }}
        >
          Ver o tutorial de novo
        </button>
      )}
      <ModoDeUso aoTrocar={aoFechar} />
      <Tema />
      <MascoteESons />
      <EstudoELembretes />
      <Sincronizacao />
      <Backup />
    </div>
  )
}

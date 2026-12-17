import { useEffect, useState } from 'react'
import '../../shared/secao.css'
import Backup from './Backup'
import { Avisos, PlanoDeRevisao } from './EstudoELembretes'
import MascoteESons from './MascoteESons'
import ModoDeUso from './ModoDeUso'
import Sincronizacao from './Sincronizacao'
import Tema from './Tema'
import { EVENTO_TUTORIAL } from '../../shared/layout/tutorialPassos'
import { usePreferencias } from '../../shared/preferencias'
import './ConfiguracoesPage.css'

const ABAS = [
  { id: 'geral', nome: 'Geral' },
  { id: 'aparencia', nome: 'Aparência' },
  { id: 'menu', nome: 'Menu' },
  { id: 'dados', nome: 'Dados' },
]

/**
 * Configurações num painel suspenso, aberto pela engrenagem do topo, em
 * abas: Geral (modo de uso, avisos e, na faculdade, o plano de revisão e o
 * tutorial), Aparência (claro/escuro, cor, texto e efeitos), Menu (o que
 * fica no alto do menu) e Dados (sincronização e backup). Fecha no ×, no
 * Esc ou clicando fora (ver o Layout).
 */
export default function ConfiguracoesPage({ aoFechar }) {
  // O tutorial e o plano de revisão são da faculdade: no estudo, não
  const { objetivo } = usePreferencias()
  const faculdade = objetivo !== 'estudo'
  const [aba, setAba] = useState('geral')

  useEffect(() => {
    if (!aoFechar) return undefined

    function tecla(evento) {
      if (evento.key === 'Escape') aoFechar()
    }

    document.addEventListener('keydown', tecla)

    return () => document.removeEventListener('keydown', tecla)
  }, [aoFechar])

  // Setas do teclado andam entre as abas (como manda o padrão de abas)
  function teclaNasAbas(evento) {
    const indice = ABAS.findIndex((item) => item.id === aba)
    const passo =
      evento.key === 'ArrowRight' ? 1 : evento.key === 'ArrowLeft' ? -1 : 0

    if (!passo) return
    evento.preventDefault()

    const proxima = ABAS[(indice + passo + ABAS.length) % ABAS.length]

    setAba(proxima.id)
    document.getElementById(`config-aba-${proxima.id}`)?.focus()
  }

  return (
    <div
      className="config-painel"
      id="config-painel"
      role="dialog"
      aria-labelledby="config-titulo"
    >
      <header className="config-painel-topo">
        <h2 id="config-titulo">Configurações</h2>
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

      <div
        className="config-abas"
        role="tablist"
        aria-label="Assuntos das configurações"
        onKeyDown={teclaNasAbas}
      >
        {ABAS.map((item) => (
          <button
            key={item.id}
            id={`config-aba-${item.id}`}
            type="button"
            role="tab"
            aria-selected={aba === item.id}
            aria-controls={`config-painel-${item.id}`}
            tabIndex={aba === item.id ? 0 : -1}
            onClick={() => setAba(item.id)}
          >
            {item.nome}
          </button>
        ))}
      </div>

      <div
        className="config-conteudo"
        id={`config-painel-${aba}`}
        role="tabpanel"
        aria-labelledby={`config-aba-${aba}`}
      >
        {aba === 'geral' && (
          <>
            <ModoDeUso aoTrocar={aoFechar} />
            <Avisos />
            {faculdade && <PlanoDeRevisao />}
            {faculdade && (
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
          </>
        )}
        {aba === 'aparencia' && <Tema />}
        {aba === 'menu' && <MascoteESons />}
        {aba === 'dados' && (
          <>
            <Sincronizacao />
            <Backup />
          </>
        )}
      </div>
    </div>
  )
}

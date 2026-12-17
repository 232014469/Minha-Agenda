import { useState } from 'react'
import { mudarPreferencia, usePreferencias } from '../../shared/preferencias'
import { mostrarAviso, podeAvisar } from '../../shared/lembretes/useLembretes'
import {
  DIAS_ANTES,
  MINUTOS_POR_DIA,
  formatarMinutos,
} from '../revisao/revisao'

const suportaAvisos = () =>
  typeof window !== 'undefined' && 'Notification' in window

/**
 * Avisos do navegador (prova amanhã, entrega hoje...). A permissão é de
 * cada aparelho: ligado num, o outro pede para permitir lá também.
 */
export function Avisos() {
  const { lembretes } = usePreferencias()
  const [mensagem, setMensagem] = useState('')
  const permitido = podeAvisar()

  async function ligarAvisos(ligar) {
    if (!ligar) {
      mudarPreferencia('lembretes', false)
      setMensagem('')
      return
    }
    if (!suportaAvisos()) {
      setMensagem('Este navegador não mostra avisos.')
      return
    }

    const resposta =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission()

    if (resposta !== 'granted') {
      setMensagem(
        'O navegador não deixou. Libere as notificações deste site nas configurações do navegador e tente de novo.',
      )
      return
    }

    mudarPreferencia('lembretes', true)
    setMensagem('Avisos ligados!')
    mostrarAviso({
      id: 'teste',
      titulo: 'Avisos ligados ✨',
      corpo: 'É assim que os lembretes do My Study vão aparecer.',
    })
  }

  return (
    <section
      className="secao-caixa config-secao"
      aria-labelledby="config-avisos-titulo"
    >
      <div className="config-linha">
        <h2 id="config-avisos-titulo">Avisos no navegador</h2>
        <label className="config-interruptor">
          <input
            type="checkbox"
            role="switch"
            aria-labelledby="config-avisos-titulo"
            checked={lembretes && permitido}
            onChange={(evento) => ligarAvisos(evento.target.checked)}
          />
          <span aria-hidden="true" />
        </label>
      </div>
      <p className="config-dica">
        Prova, entrega e faltas no limite, com o app aberto (mesmo em outra
        aba). No celular, instale o app na tela inicial.
      </p>
      {lembretes && !permitido && suportaAvisos() && (
        <button
          type="button"
          className="config-botao"
          onClick={() => ligarAvisos(true)}
        >
          Permitir avisos neste aparelho
        </button>
      )}
      {mensagem && (
        <p className="config-dica" role="status">
          {mensagem}
        </p>
      )}
    </section>
  )
}

/**
 * Plano de revisão das provas da faculdade: quanto estudar por dia e com
 * quantos dias de antecedência.
 */
export function PlanoDeRevisao() {
  const { revisao, revisaoMinutos, revisaoDias } = usePreferencias()

  return (
    <section
      className="secao-caixa config-secao"
      aria-labelledby="config-revisao-titulo"
    >
      <div className="config-linha">
        <h2 id="config-revisao-titulo">Revisão antes das provas</h2>
        <label className="config-interruptor">
          <input
            type="checkbox"
            role="switch"
            aria-labelledby="config-revisao-titulo"
            checked={revisao}
            onChange={(evento) =>
              mudarPreferencia('revisao', evento.target.checked)
            }
          />
          <span aria-hidden="true" />
        </label>
      </div>
      {revisao && (
        <div className="config-revisao">
          <label>
            Tempo por dia
            <select
              value={revisaoMinutos}
              onChange={(evento) =>
                mudarPreferencia('revisaoMinutos', Number(evento.target.value))
              }
            >
              {MINUTOS_POR_DIA.map((minutos) => (
                <option key={minutos} value={minutos}>
                  {formatarMinutos(minutos)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Começar
            <select
              value={revisaoDias}
              onChange={(evento) =>
                mudarPreferencia('revisaoDias', Number(evento.target.value))
              }
            >
              {DIAS_ANTES.map((dias) => (
                <option key={dias} value={dias}>
                  {dias} dias antes
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <p className="config-dica">
        Aparece na Agenda e no painel de provas; provas próximas dividem o
        tempo.
      </p>
    </section>
  )
}

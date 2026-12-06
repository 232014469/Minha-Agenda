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
 * Plano de revisão das provas (quanto estudar por dia e com quantos dias de
 * antecedência) e os avisos do navegador. A permissão dos avisos é de cada
 * aparelho: ligado num, o outro pede para permitir lá também.
 */
export default function EstudoELembretes() {
  const { revisao, revisaoMinutos, revisaoDias, lembretes } = usePreferencias()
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
      aria-labelledby="config-estudo-titulo"
    >
      <h2 id="config-estudo-titulo">Estudo e lembretes</h2>

      <label className="config-chave-liga">
        <input
          type="checkbox"
          checked={revisao}
          onChange={(evento) =>
            mudarPreferencia('revisao', evento.target.checked)
          }
        />
        Montar um plano de revisão antes das provas
      </label>
      <div className="config-revisao">
        <label>
          Tempo por dia
          <select
            value={revisaoMinutos}
            disabled={!revisao}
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
            disabled={!revisao}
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
      <p className="config-dica">
        As revisões aparecem na Agenda e no painel de provas. Quando duas provas
        disputam os mesmos dias, o tempo é dividido e o app avisa.
      </p>

      <label className="config-chave-liga">
        <input
          type="checkbox"
          checked={lembretes && permitido}
          onChange={(evento) => ligarAvisos(evento.target.checked)}
        />
        Avisos no navegador
      </label>
      {lembretes && !permitido && suportaAvisos() && (
        <button
          type="button"
          className="config-botao"
          onClick={() => ligarAvisos(true)}
        >
          Permitir avisos neste aparelho
        </button>
      )}
      <p className="config-dica">
        Prova amanhã, entrega hoje ou daqui a pouco, faltas no limite e a
        revisão do dia. Chegam enquanto o My Study estiver aberto, mesmo em
        outra aba ou minimizado. No celular, instale o app na tela inicial.
      </p>
      {mensagem && (
        <p className="config-dica" role="status">
          {mensagem}
        </p>
      )}
    </section>
  )
}

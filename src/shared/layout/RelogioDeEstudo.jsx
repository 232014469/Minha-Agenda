import { useEffect, useMemo, useRef, useState } from 'react'
import {
  chaveDoDia,
  somarTempo,
  textoDoTempo,
} from '../../features/estudo/estudo'
import { alterarEstudo, useEstudo } from '../../features/estudo/estudoStore'
import { mudarPreferencia, usePreferencias } from '../preferencias'
import {
  FOCOS_ATE_PAUSA_LONGA,
  NOMES_DAS_ETAPAS,
  OPCOES_DE_FOCO,
  OPCOES_DE_PAUSA,
  ajustarDuracoes,
  atualizar,
  duracoesDe,
  formatar,
  iniciar,
  lerRelogio,
  minutosDeFoco,
  pausar,
  proximaEtapa,
  reiniciar,
  restanteDe,
  salvarRelogio,
} from '../relogio/pomodoro'
import { tocarSino } from '../relogio/sino'
import './RelogioDeEstudo.css'

const ICONES = {
  iniciar: (
    <path d="M5 3.2v9.6c0 .6.7 1 1.2.6l7-4.8a.8.8 0 0 0 0-1.2l-7-4.8C5.7 2.2 5 2.6 5 3.2Z" />
  ),
  pausar: (
    <>
      <rect x="3.5" y="3" width="3.2" height="10" rx="1" />
      <rect x="9.3" y="3" width="3.2" height="10" rx="1" />
    </>
  ),
  reiniciar: (
    <path d="M8 2.5a5.5 5.5 0 1 1-5.2 3.7l1.6.6A3.8 3.8 0 1 0 8 4.2v1.9L4.8 3.4 8 .6Z" />
  ),
  ajustar: (
    <path d="M2 4.2h7.2M12.6 4.2H14M2 11.8h1.4M6.8 11.8H14M10.9 2.5v3.4M5.1 10.1v3.4" />
  ),
  pular: (
    <>
      <path d="M2.5 3.4v9.2c0 .6.7.9 1.2.6l6.4-4.6a.7.7 0 0 0 0-1.2L3.7 2.8c-.5-.3-1.2 0-1.2.6Z" />
      <rect x="11" y="3" width="2.6" height="10" rx="1" />
    </>
  ),
}

/** No modo estudo, as etapas se chamam estudo e descanso. */
const NOMES_NO_ESTUDO = {
  foco: 'Estudo',
  pausa: 'Descanso',
  pausaLonga: 'Descanso longo',
}

function Icone({ nome }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      className={nome === 'ajustar' ? 'relogio-icone-traco' : undefined}
    >
      {ICONES[nome]}
    </svg>
  )
}

/**
 * Os tempos do relógio: quanto dura o estudo (foco) e o descanso (pausa).
 * A pausa longa, a cada 4 focos, é o triplo do descanso.
 */
function AjustarTempos({ foco, pausa, aoMudar, aoFechar, estudo }) {
  return (
    <div className="relogio-ajustes">
      <label>
        {estudo ? 'Estudo' : 'Foco'}
        <select
          value={foco}
          onChange={(evento) => aoMudar(Number(evento.target.value), pausa)}
        >
          {OPCOES_DE_FOCO.map((minutos) => (
            <option key={minutos} value={minutos}>
              {minutos} min
            </option>
          ))}
        </select>
      </label>
      <label>
        {estudo ? 'Descanso' : 'Pausa'}
        <select
          value={pausa}
          onChange={(evento) => aoMudar(foco, Number(evento.target.value))}
        >
          {OPCOES_DE_PAUSA.map((minutos) => (
            <option key={minutos} value={minutos}>
              {minutos} min
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="relogio-pronto" onClick={aoFechar}>
        Pronto
      </button>
    </div>
  )
}

/**
 * Relógio de estudo (pomodoro): no alto do menu quando escolhido nas
 * Configurações (no modo estudo, no lugar do lembrete). No menu é simples:
 * etapa, tempo, uma barra que esvazia, os focos do dia e os botões; no
 * celular, `compacto`, vira uma faixa em cima do título. Ao acabar uma etapa
 * toca um sininho (se os sons estão ligados) e passa para a próxima, parada.
 * Os tempos de estudo e de descanso se ajustam no próprio relógio. No modo
 * estudo, o tempo de cada foco (inteiro, ou o que andou antes de pular ou
 * recomeçar) soma no dia e aparece no Acompanhamento.
 */
export default function RelogioDeEstudo({ compacto = false }) {
  const { sons, objetivo, relogioFoco, relogioPausa } = usePreferencias()
  const estudo = objetivo === 'estudo'
  const { tempo: tempoPorDia } = useEstudo()
  const duracoes = useMemo(
    () => duracoesDe(relogioFoco, relogioPausa),
    [relogioFoco, relogioPausa],
  )
  const [relogio, setRelogio] = useState(() => lerRelogio(Date.now(), duracoes))
  const [agora, setAgora] = useState(() => Date.now())
  const [ajustando, setAjustando] = useState(false)
  const tituloOriginal = useRef(null)
  // O fim (fimEm) do último foco já contado: o mesmo foco não conta duas
  // vezes, mesmo que o relógio "bata" de novo antes da tela atualizar
  const focoContado = useRef(null)

  // Minutos de foco viram tempo de estudo do dia (só no modo estudo)
  function contarEstudo(minutos) {
    if (!estudo || minutos < 1) return
    alterarEstudo((atual) => somarTempo(atual, chaveDoDia(new Date()), minutos))
  }

  // Enquanto roda, confere a cada segundo; ao acabar, toca e avança
  useEffect(() => {
    if (!relogio.rodando) return undefined

    const intervalo = setInterval(() => {
      const instante = Date.now()
      const novo = atualizar(relogio, instante, duracoes)

      setAgora(instante)
      if (novo === relogio) return
      if (novo.etapa !== relogio.etapa) {
        if (sons) tocarSino()
        // O foco terminou: conta inteiro
        if (
          estudo &&
          relogio.etapa === 'foco' &&
          focoContado.current !== relogio.fimEm
        ) {
          focoContado.current = relogio.fimEm
          const minutos = minutosDeFoco(relogio, instante, duracoes)

          if (minutos > 0) {
            alterarEstudo((atual) =>
              somarTempo(atual, chaveDoDia(new Date(instante)), minutos),
            )
          }
        }
      }
      setRelogio(novo)
    }, 1000)

    return () => clearInterval(intervalo)
  }, [relogio, sons, duracoes, estudo])

  useEffect(() => salvarRelogio(relogio), [relogio])

  const nomes = estudo ? NOMES_NO_ESTUDO : NOMES_DAS_ETAPAS
  const etapa = { nome: nomes[relogio.etapa] }
  const restante = restanteDe(relogio, agora)
  const tempo = formatar(restante)
  const andou = Math.min(1, Math.max(0, 1 - restante / duracoes[relogio.etapa]))
  const estudadoHoje = tempoPorDia[chaveDoDia(new Date(agora))] ?? 0

  function mudarTempos(foco, pausa) {
    mudarPreferencia('relogioFoco', foco)
    mudarPreferencia('relogioPausa', pausa)
    setRelogio(ajustarDuracoes(relogio, duracoes, duracoesDe(foco, pausa)))
  }

  // O tempo aparece também na aba do navegador enquanto roda
  useEffect(() => {
    if (tituloOriginal.current === null) {
      tituloOriginal.current = document.title
    }
    const original = tituloOriginal.current

    document.title = relogio.rodando
      ? [`${tempo} · ${etapa.nome}`, original].filter(Boolean).join(' — ')
      : original
  }, [relogio.rodando, tempo, etapa.nome])

  useEffect(
    () => () => {
      if (tituloOriginal.current !== null) {
        document.title = tituloOriginal.current
      }
    },
    [],
  )

  function alternar() {
    const instante = Date.now()

    setAgora(instante)
    setRelogio(
      relogio.rodando ? pausar(relogio, instante) : iniciar(relogio, instante),
    )
  }

  const noCiclo = relogio.feitos % FOCOS_ATE_PAUSA_LONGA
  const pausaClasse = relogio.etapa === 'foco' ? '' : ' relogio-em-pausa'

  const botoes = (
    <div
      className="relogio-botoes"
      role="group"
      aria-label="Controles do relógio"
    >
      <button
        type="button"
        aria-label="Recomeçar a etapa"
        title="Recomeçar"
        onClick={() => {
          contarEstudo(minutosDeFoco(relogio, Date.now(), duracoes))
          setRelogio(reiniciar(relogio, duracoes))
        }}
      >
        <Icone nome="reiniciar" />
      </button>
      <button
        type="button"
        className="relogio-principal"
        aria-label={relogio.rodando ? 'Pausar o relógio' : 'Começar o relógio'}
        title={relogio.rodando ? 'Pausar' : 'Começar'}
        onClick={alternar}
      >
        <Icone nome={relogio.rodando ? 'pausar' : 'iniciar'} />
      </button>
      <button
        type="button"
        aria-label="Pular para a próxima etapa"
        title="Pular"
        onClick={() => {
          contarEstudo(minutosDeFoco(relogio, Date.now(), duracoes))
          setRelogio(proximaEtapa(relogio, { duracoes }))
        }}
      >
        <Icone nome="pular" />
      </button>
      <button
        type="button"
        aria-label="Ajustar os tempos de estudo e descanso"
        aria-expanded={ajustando}
        title="Ajustar tempos"
        onClick={() => setAjustando((aberto) => !aberto)}
      >
        <Icone nome="ajustar" />
      </button>
    </div>
  )

  const ajustes = ajustando && (
    <AjustarTempos
      foco={relogioFoco}
      pausa={relogioPausa}
      estudo={estudo}
      aoMudar={mudarTempos}
      aoFechar={() => setAjustando(false)}
    />
  )

  const focos = (
    <p
      className="relogio-focos"
      aria-label={`${relogio.feitos} ${relogio.feitos === 1 ? 'foco feito' : 'focos feitos'} hoje`}
    >
      {Array.from({ length: FOCOS_ATE_PAUSA_LONGA }, (_, indice) => (
        <span
          key={indice}
          className={indice < noCiclo ? 'relogio-foco-feito' : undefined}
        />
      ))}
      {estudo
        ? estudadoHoje > 0 && <small>{textoDoTempo(estudadoHoje)} hoje</small>
        : relogio.feitos > 0 && <small>{relogio.feitos} hoje</small>}
    </p>
  )

  if (compacto) {
    return (
      <section
        className={`relogio-compacto${pausaClasse}`}
        aria-label="Relógio de estudo"
      >
        <span
          className="relogio-mini-anel"
          style={{ '--andou': andou }}
          aria-hidden="true"
        />
        <p className="relogio-mini-tempo">
          <strong role="timer">{tempo}</strong>
          <span>{etapa.nome}</span>
        </p>
        {focos}
        {botoes}
        {ajustes}
      </section>
    )
  }

  return (
    <section className={`relogio${pausaClasse}`} aria-label="Relógio de estudo">
      <span className="relogio-etapa">{etapa.nome}</span>
      <strong className="relogio-tempo" role="timer">
        {tempo}
      </strong>
      <span
        className="relogio-barra"
        style={{ '--andou': andou }}
        aria-hidden="true"
      />
      {focos}
      {botoes}
      {ajustes}
    </section>
  )
}

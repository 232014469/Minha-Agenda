import { useEffect, useState } from 'react'
import {
  EVENTO_TEMA_RECEBIDO,
  MODOS,
  TEMAS,
  aplicarModo,
  aplicarTema,
  lerModo,
  lerTema,
} from '../../config/tema'
import {
  FONTES,
  mudarPreferencia,
  usePreferencias,
} from '../../shared/preferencias'

/** Uma chave de liga e desliga, com o nome à esquerda. */
function Interruptor({ id, nome, dica, ligado, aoMudar }) {
  return (
    <div className="config-linha">
      <span className="config-linha-nome">
        <span id={id}>{nome}</span>
        {dica && <small>{dica}</small>}
      </span>
      <label className="config-interruptor">
        <input
          type="checkbox"
          role="switch"
          aria-labelledby={id}
          checked={ligado}
          onChange={(evento) => aoMudar(evento.target.checked)}
        />
        <span aria-hidden="true" />
      </label>
    </div>
  )
}

/**
 * Aparência do app neste aparelho, em linhas compactas: claro, escuro ou
 * automático; a cor (só as bolinhas, o nome fica para o leitor de tela e
 * ao passar o mouse; o Vidro é um tema à parte, todo de vidro líquido, com
 * fundo próprio, então nele o claro/escuro some); o tamanho do texto; e o
 * céu animado.
 */
export default function Tema() {
  const { ceu, fonte } = usePreferencias()
  const [atual, setAtual] = useState(lerTema)
  const [modo, setModo] = useState(lerModo)

  // Tema ou modo trocados em outro aparelho: a escolha marcada acompanha
  useEffect(() => {
    function reler() {
      setAtual(lerTema())
      setModo(lerModo())
    }

    window.addEventListener(EVENTO_TEMA_RECEBIDO, reler)

    return () => window.removeEventListener(EVENTO_TEMA_RECEBIDO, reler)
  }, [])

  return (
    <section
      className="secao-caixa config-secao config-aparencia"
      aria-label="Aparência"
    >
      {atual === 'vidro' ? (
        <p className="config-linha config-dica">
          O Vidro tem o próprio fundo, azulado: claro e escuro não mudam nele.
        </p>
      ) : (
        <fieldset className="config-linha">
          <legend className="config-linha-nome">Modo</legend>
          <span className="config-segmentos">
            {MODOS.map((opcao) => (
              <label key={opcao.id} title={opcao.dica ?? opcao.nome}>
                <input
                  type="radio"
                  name="modo"
                  aria-label={
                    opcao.dica ? `${opcao.nome} (${opcao.dica})` : opcao.nome
                  }
                  value={opcao.id}
                  checked={modo === opcao.id}
                  onChange={() => setModo(aplicarModo(opcao.id))}
                />
                {opcao.id === 'auto' ? 'Auto' : opcao.nome}
              </label>
            ))}
          </span>
        </fieldset>
      )}

      <fieldset className="config-linha">
        <legend className="config-linha-nome">Cor</legend>
        <span className="config-cores">
          {TEMAS.map((tema) => (
            <label
              key={tema.id}
              className={`config-cor config-tema-${tema.id}`}
              data-tema={tema.id}
              title={tema.nome}
            >
              <input
                type="radio"
                name="tema"
                value={tema.id}
                aria-label={tema.nome}
                checked={atual === tema.id}
                onChange={() => setAtual(aplicarTema(tema.id))}
              />
              <span className="config-tema-amostra" aria-hidden="true" />
            </label>
          ))}
        </span>
      </fieldset>

      <fieldset className="config-linha">
        <legend className="config-linha-nome">Texto</legend>
        <span className="config-segmentos">
          {FONTES.map((opcao) => (
            <label key={opcao.id} title={opcao.nome}>
              <input
                type="radio"
                name="fonte"
                value={opcao.id}
                aria-label={opcao.nome}
                checked={fonte === opcao.id}
                onChange={() => mudarPreferencia('fonte', opcao.id)}
              />
              <span
                className="config-fonte-amostra"
                style={{ fontSize: `${opcao.escala}em` }}
                aria-hidden="true"
              >
                Aa
              </span>
            </label>
          ))}
        </span>
      </fieldset>

      <Interruptor
        id="config-ceu"
        nome="Céu animado"
        dica="sol, nuvens, chuva e lua"
        ligado={ceu}
        aoMudar={(ligado) => mudarPreferencia('ceu', ligado)}
      />
    </section>
  )
}

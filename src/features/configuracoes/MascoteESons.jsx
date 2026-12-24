import { GATOS, urlDoSprite } from '../../shared/gatinhos/gatos'
import { mudarPreferencia, usePreferencias } from '../../shared/preferencias'

const OPCOES_DO_CANTINHO = [
  { id: 'lembrete', nome: 'Lembrete', dica: 'bilhete para escrever' },
  { id: 'relogio', nome: 'Relógio de estudo', dica: 'estudo e descanso' },
  { id: 'hoje', nome: 'Hoje', dica: 'a data e a próxima entrega' },
  { id: 'gatinho', nome: 'Gatinho', dica: 'bichinho virtual' },
]

/** Uma chave de liga e desliga, com o nome à esquerda. */
function Interruptor({ id, nome, dica, ligado, desligado, aoMudar }) {
  return (
    <div className={`config-linha${desligado ? ' config-linha-apagada' : ''}`}>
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
          disabled={desligado}
          onChange={(evento) => aoMudar(evento.target.checked)}
        />
        <span aria-hidden="true" />
      </label>
    </div>
  )
}

/**
 * O que fica no alto do menu (lembrete, relógio de estudo, "Hoje" ou o
 * gatinho) e os sons. A escolha do gatinho e os miados só aparecem com o
 * gatinho ligado.
 */
export default function MascoteESons() {
  const { mascote, sons, bordoes, cantinho } = usePreferencias()
  const gatinho = cantinho === 'gatinho'
  // No tema Sóbrio (o de entrada) não há gatinho nem bordões
  const sobrio = document.documentElement.dataset.tema === 'sobrio'
  const opcoes = sobrio
    ? OPCOES_DO_CANTINHO.filter((opcao) => opcao.id !== 'gatinho')
    : OPCOES_DO_CANTINHO

  return (
    <section
      className="secao-caixa config-secao"
      aria-labelledby="config-mascote-titulo"
    >
      <h2 id="config-mascote-titulo">No alto do menu</h2>
      <fieldset className="config-cantinho">
        <legend className="so-leitor">No alto do menu</legend>
        {opcoes.map((opcao) => (
          <label key={opcao.id} className="config-cantinho-opcao">
            <input
              type="radio"
              name="cantinho"
              value={opcao.id}
              checked={cantinho === opcao.id}
              onChange={() => mudarPreferencia('cantinho', opcao.id)}
            />
            <span>
              <strong>{opcao.nome}</strong> <small>{opcao.dica}</small>
            </span>
          </label>
        ))}
      </fieldset>

      {gatinho && (
        <fieldset className="config-mascotes">
          <legend className="config-linha-nome">Qual gatinho</legend>
          {GATOS.map((opcao) => (
            <label key={opcao.id} className="config-mascote" title={opcao.nome}>
              <input
                type="radio"
                name="mascote"
                value={opcao.id}
                checked={mascote === opcao.id}
                onChange={() => mudarPreferencia('mascote', opcao.id)}
              />
              <span
                className="config-mascote-gato"
                aria-hidden="true"
                style={{
                  backgroundImage: `url(${urlDoSprite(opcao.id, 'idle_blink')})`,
                }}
              />
              <span className="so-leitor">{opcao.nome}</span>
            </label>
          ))}
        </fieldset>
      )}

      {sobrio ? (
        <p className="config-dica">
          No tema Sóbrio não há gatinho nem bordões. Escolha outro tema para
          ligar.
        </p>
      ) : (
        <div className="config-linhas">
          {gatinho && (
            <Interruptor
              id="config-miados"
              nome="Miados"
              dica="ao clicar no gatinho"
              ligado={sons}
              aoMudar={(ligado) => mudarPreferencia('sons', ligado)}
            />
          )}
          <Interruptor
            id="config-bordoes"
            nome="Bordões da Wanessa Wolf"
            dica="ao concluir, ao anotar falta e em atraso"
            ligado={bordoes}
            desligado={gatinho && !sons}
            aoMudar={(ligado) => mudarPreferencia('bordoes', ligado)}
          />
        </div>
      )}
    </section>
  )
}

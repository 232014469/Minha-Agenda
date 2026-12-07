import { MAXIMO_DE_OPCOES, resultadoDaEnquete, votar } from './enquetes'
import { novoId } from './grupo'
import { iniciaisDe } from './pinturaDeQuemFaz'
import './colaboracao.css'

/**
 * Montar a enquete de um recado: as opções (de 2 a 8), se dá para escolher
 * mais de uma e um atalho com os melhores horários do grupo. Devolve a
 * enquete pronta em `aoMudar` (ou null, sem enquete).
 */
export function EditarEnquete({ enquete, aoMudar, horarios }) {
  const ativa = Boolean(enquete)
  const opcoes = enquete?.opcoes ?? []
  const mudarOpcoes = (novas) => aoMudar({ ...enquete, opcoes: novas })

  return (
    <fieldset className="enquete-editar">
      <label className="comu-marcar">
        <input
          type="checkbox"
          checked={ativa}
          onChange={(evento) =>
            aoMudar(
              evento.target.checked
                ? {
                    opcoes: [
                      { id: novoId(), texto: '' },
                      { id: novoId(), texto: '' },
                    ],
                  }
                : null,
            )
          }
        />
        📊 Fazer uma enquete
      </label>
      {ativa && (
        <>
          <ol className="enquete-opcoes-editar">
            {opcoes.map((opcao, indice) => (
              <li key={opcao.id}>
                <input
                  type="text"
                  value={opcao.texto}
                  maxLength={80}
                  placeholder={`Opção ${indice + 1}`}
                  aria-label={`Opção ${indice + 1}`}
                  onChange={(evento) =>
                    mudarOpcoes(
                      opcoes.map((outra) =>
                        outra.id === opcao.id
                          ? { ...outra, texto: evento.target.value }
                          : outra,
                      ),
                    )
                  }
                />
                {opcoes.length > 2 && (
                  <button
                    type="button"
                    aria-label={`Tirar a opção ${indice + 1}`}
                    onClick={() =>
                      mudarOpcoes(
                        opcoes.filter((outra) => outra.id !== opcao.id),
                      )
                    }
                  >
                    ×
                  </button>
                )}
              </li>
            ))}
          </ol>
          <div className="enquete-atalhos">
            {opcoes.length < MAXIMO_DE_OPCOES && (
              <button
                type="button"
                className="comu-link"
                onClick={() =>
                  mudarOpcoes([...opcoes, { id: novoId(), texto: '' }])
                }
              >
                ＋ Opção
              </button>
            )}
            {horarios.length > 0 && (
              <button
                type="button"
                className="comu-link"
                title="Usa a disponibilidade de cada um"
                onClick={() =>
                  mudarOpcoes(
                    // Sempre pelo menos 2 campos (o outro fica para escrever)
                    [...horarios, ...(horarios.length < 2 ? [''] : [])].map(
                      (texto) => ({ id: novoId(), texto }),
                    ),
                  )
                }
              >
                🗓️ Usar os melhores horários do grupo
              </button>
            )}
          </div>
          <label className="comu-marcar">
            <input
              type="checkbox"
              checked={Boolean(enquete.varias)}
              onChange={(evento) =>
                aoMudar({ ...enquete, varias: evento.target.checked })
              }
            />
            Pode escolher mais de uma
          </label>
        </>
      )}
    </fieldset>
  )
}

/** A enquete de um recado aberto: tocar numa opção vota (ou tira o voto). */
export function VotarNaEnquete({
  recado,
  votos,
  eu,
  membros,
  membroDe,
  aoVotar,
}) {
  const resultado = resultadoDaEnquete(recado, votos, eu)
  const ativos = membros.filter((membro) => !membro.saiu)
  const faltam = ativos.filter(
    (membro) =>
      !resultado.opcoes.some((opcao) => opcao.ids.includes(membro.id)),
  )
  const maisVotada = Math.max(
    ...resultado.opcoes.map((opcao) => opcao.ids.length),
  )

  return (
    <section className="enquete" aria-label="Enquete">
      <h3>
        📊 Enquete{' '}
        <small>
          {resultado.votaram} de {ativos.length} votaram
          {recado.enquete.varias ? ' · pode escolher mais de uma' : ''}
        </small>
      </h3>
      <ul className="enquete-opcoes">
        {resultado.opcoes.map((opcao) => {
          const minha = resultado.meu.includes(opcao.id)

          return (
            <li key={opcao.id}>
              <button
                type="button"
                className={`enquete-opcao${minha ? ' minha' : ''}${
                  opcao.ids.length && opcao.ids.length === maisVotada
                    ? ' lider'
                    : ''
                }`}
                aria-pressed={minha}
                onClick={() => aoVotar(votar(recado, votos, eu, opcao.id))}
              >
                <span
                  className="enquete-barra"
                  style={{ width: `${opcao.porcento}%` }}
                  aria-hidden="true"
                />
                <span className="enquete-marca" aria-hidden="true">
                  {minha ? '✓' : ''}
                </span>
                <span className="enquete-texto">{opcao.texto}</span>
                <span className="enquete-quem" aria-hidden="true">
                  {opcao.ids.slice(0, 4).map((id) => {
                    const membro = membroDe(id)

                    return membro ? (
                      <span
                        key={id}
                        className={`quem-inicial materia-cor-${membro.cor}`}
                        title={membro.nome}
                      >
                        {iniciaisDe(membro.nome)}
                      </span>
                    ) : null
                  })}
                  {opcao.ids.length > 4 && (
                    <span className="quem-inicial quem-inicial-mais">
                      +{opcao.ids.length - 4}
                    </span>
                  )}
                </span>
                <span className="enquete-conta">
                  {opcao.ids.length} · {opcao.porcento}%
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {faltam.length > 0 && resultado.votaram > 0 && (
        <p className="comu-nota">
          Falta votar: {faltam.map((membro) => membro.nome).join(', ')}
        </p>
      )}
    </section>
  )
}

import { useLayoutEffect, useRef, useState } from 'react'
import { entregasPorSemana } from './entregasPorSemana'

const ALTURA = 230
const MARGEM = { cima: 18, direita: 18, baixo: 30, esquerda: 34 }

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

/** Um teto "redondo" para o eixo: 4, 6, 10, 15, 20... */
function teto(maior) {
  if (maior <= 4) return 4
  if (maior <= 6) return 6
  if (maior <= 10) return 10

  return Math.ceil(maior / 5) * 5
}

function detalhe(semana) {
  const partes = [
    semana.concluidas && plural(semana.concluidas, 'concluída', 'concluídas'),
    semana.pendentes && `${semana.pendentes} a fazer`,
    semana.atrasadas && plural(semana.atrasadas, 'atrasada', 'atrasadas'),
  ].filter(Boolean)

  return partes.length ? partes.join(' · ') : 'Nenhuma entrega'
}

/**
 * Entregas do semestre em linha, uma marca por semana (pela data do prazo):
 * mostra as semanas mais puxadas e as mais leves. A semana de hoje fica
 * marcada. Passar o cursor (ou o foco, com as setas) mostra os números de
 * cada semana.
 */
export default function GraficoDeEntregas({ itens }) {
  const caixa = useRef(null)
  const [largura, setLargura] = useState(800)
  const [ativa, setAtiva] = useState(null)
  const semanas = entregasPorSemana(itens)

  useLayoutEffect(() => {
    const elemento = caixa.current

    if (!elemento) return undefined

    const medir = () => setLargura(Math.max(280, elemento.clientWidth))

    medir()
    if (typeof ResizeObserver === 'undefined') return undefined

    const observador = new ResizeObserver(medir)

    observador.observe(elemento)

    return () => observador.disconnect()
  }, [])

  const total = semanas.reduce((soma, semana) => soma + semana.total, 0)
  const concluidas = semanas.reduce(
    (soma, semana) => soma + semana.concluidas,
    0,
  )
  const maximo = teto(Math.max(0, ...semanas.map((semana) => semana.total)))
  const larguraUtil = largura - MARGEM.esquerda - MARGEM.direita
  const alturaUtil = ALTURA - MARGEM.cima - MARGEM.baixo
  const passo = semanas.length > 1 ? larguraUtil / (semanas.length - 1) : 0
  const xDe = (indice) =>
    MARGEM.esquerda + (semanas.length > 1 ? indice * passo : larguraUtil / 2)
  const yDe = (valor) => MARGEM.cima + alturaUtil * (1 - valor / maximo)
  const pontos = semanas.map((semana, indice) => [
    xDe(indice),
    yDe(semana.total),
  ])
  const linha = pontos
    .map(([x, y], indice) => `${indice ? 'L' : 'M'}${x} ${y}`)
    .join(' ')
  const area = pontos.length
    ? `${linha} L${pontos.at(-1)[0]} ${yDe(0)} L${pontos[0][0]} ${yDe(0)} Z`
    : ''
  const marcas = [0, maximo / 2, maximo]
  // Muitas semanas: rótulo de duas em duas
  const pulo = largura / Math.max(1, semanas.length) < 46 ? 2 : 1
  const semana = ativa === null ? null : semanas[ativa]

  function tecla(evento) {
    if (!semanas.length) return
    if (evento.key === 'ArrowRight') {
      evento.preventDefault()
      setAtiva((indice) =>
        indice === null ? 0 : Math.min(semanas.length - 1, indice + 1),
      )
    }
    if (evento.key === 'ArrowLeft') {
      evento.preventDefault()
      setAtiva((indice) =>
        indice === null ? semanas.length - 1 : Math.max(0, indice - 1),
      )
    }
  }

  return (
    <section
      className="agenda-caixa agenda-grafico"
      aria-labelledby="grafico-titulo"
    >
      <div className="agenda-grafico-topo">
        <div>
          <h2 id="grafico-titulo">Entregas do semestre</h2>
          <p className="agenda-nota">
            Por semana, pela data de entrega. Passe o mouse para ver cada uma.
          </p>
        </div>
        {total > 0 && (
          <p className="agenda-grafico-resumo">
            <strong>{total}</strong> {total === 1 ? 'entrega' : 'entregas'} ·{' '}
            {Math.round((concluidas / total) * 100)}% concluídas
          </p>
        )}
      </div>

      {!semanas.length ? (
        <p className="agenda-nota">Nenhuma entrega no semestre ainda.</p>
      ) : (
        <div
          className="agenda-grafico-area"
          ref={caixa}
          tabIndex={0}
          role="group"
          aria-label="Gráfico de entregas por semana (setas para navegar)"
          onKeyDown={tecla}
          onBlur={() => setAtiva(null)}
          onMouseLeave={() => setAtiva(null)}
        >
          <svg
            width={largura}
            height={ALTURA}
            viewBox={`0 0 ${largura} ${ALTURA}`}
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="agenda-grafico-sombra"
                x1="0"
                x2="0"
                y1="0"
                y2="1"
              >
                <stop offset="0" stopColor="var(--tema)" stopOpacity="0.22" />
                <stop offset="1" stopColor="var(--tema)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {marcas.map((valor) => (
              <g key={valor}>
                <line
                  className="agenda-grafico-grade"
                  x1={MARGEM.esquerda}
                  x2={largura - MARGEM.direita}
                  y1={yDe(valor)}
                  y2={yDe(valor)}
                />
                <text
                  className="agenda-grafico-eixo"
                  x={MARGEM.esquerda - 10}
                  y={yDe(valor) + 4}
                  textAnchor="end"
                >
                  {Number.isInteger(valor) ? valor : valor.toFixed(1)}
                </text>
              </g>
            ))}

            {semanas.map(
              (cada, indice) =>
                indice % pulo === 0 && (
                  <text
                    key={cada.rotulo}
                    className={`agenda-grafico-eixo${cada.atual ? ' agenda-grafico-hoje' : ''}`}
                    x={xDe(indice)}
                    y={ALTURA - 8}
                    textAnchor="middle"
                  >
                    {cada.atual ? 'hoje' : cada.rotulo}
                  </text>
                ),
            )}

            <path className="agenda-grafico-preenchimento" d={area} />
            <path className="agenda-grafico-linha" d={linha} pathLength="1" />

            {semana && (
              <line
                className="agenda-grafico-guia"
                x1={xDe(ativa)}
                x2={xDe(ativa)}
                y1={MARGEM.cima}
                y2={yDe(0)}
              />
            )}

            {pontos.map(([x, y], indice) => (
              <circle
                key={semanas[indice].rotulo}
                className={`agenda-grafico-ponto${
                  semanas[indice].atual ? ' agenda-grafico-ponto-hoje' : ''
                }${indice === ativa ? ' ativo' : ''}`}
                cx={x}
                cy={y}
                r={indice === ativa ? 7 : semanas[indice].atual ? 6 : 4.5}
              />
            ))}

            {/* Faixas invisíveis, uma por semana, para o cursor */}
            {semanas.map((cada, indice) => (
              <rect
                key={cada.rotulo}
                x={xDe(indice) - Math.max(passo, 24) / 2}
                y={0}
                width={Math.max(passo, 24)}
                height={ALTURA}
                fill="transparent"
                onMouseEnter={() => setAtiva(indice)}
              />
            ))}
          </svg>

          {semana && (
            <div
              className="agenda-grafico-dica"
              style={{
                left: Math.min(Math.max(xDe(ativa), 90), largura - 90),
                top: Math.max(yDe(semana.total) - 12, 0),
              }}
              role="status"
            >
              <strong>
                {semana.atual ? 'Esta semana' : `Semana de ${semana.rotulo}`}
              </strong>
              <span>{plural(semana.total, 'entrega', 'entregas')}</span>
              <span>{detalhe(semana)}</span>
            </div>
          )}
        </div>
      )}

      {semanas.length > 0 && (
        <table className="agenda-so-leitor">
          <caption>Entregas por semana</caption>
          <thead>
            <tr>
              <th scope="col">Semana</th>
              <th scope="col">Entregas</th>
              <th scope="col">Situação</th>
            </tr>
          </thead>
          <tbody>
            {semanas.map((cada) => (
              <tr key={cada.rotulo}>
                <th scope="row">{cada.rotulo}</th>
                <td>{cada.total}</td>
                <td>{detalhe(cada)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

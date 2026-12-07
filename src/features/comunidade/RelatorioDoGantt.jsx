import { useState } from 'react'
import { diaDe, montarGantt } from './gantt'
import { contribuicaoDoGrupo, textoDaContribuicao } from './contribuicao'
import { IniciaisDeQuemFaz, LegendaDeQuemFaz } from './MarcasDeQuemFaz'
import './colaboracao.css'
import { pinturaDaBarra, quemFaz } from './pinturaDeQuemFaz'
import { vivos } from './grupo'
import { SITUACAO, gerarRelatorio, textoDoRelatorio } from './relatorio'
import './RelatorioDoGantt.css'

const curta = (texto) =>
  diaDe(texto)?.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  }) ?? ''

/** Barrinha de progresso: feitas (cheia) e em andamento (listrada). */
function Barra({ feitas, fazendo = 0, total, rotulo }) {
  const parte = (valor) => (total ? `${(valor / total) * 100}%` : '0%')

  return (
    <span
      className="rel-barra"
      role="img"
      aria-label={rotulo ?? `${feitas} de ${total} feitas`}
    >
      <span className="rel-barra-feita" style={{ width: parte(feitas) }} />
      <span className="rel-barra-fazendo" style={{ width: parte(fazendo) }} />
    </span>
  )
}

/**
 * Relatório do grupo a partir do Gantt: números gerais, burndown, cada
 * sprint e cada integrante. Dá para copiar em texto ou imprimir (PDF).
 */
export default function RelatorioDoGantt({ grupo, membros, membroDe }) {
  const [copiado, setCopiado] = useState(false)
  const hoje = new Date()
  const relatorio = gerarRelatorio({
    sprints: vivos(grupo.sprints),
    cartoes: vivos(grupo.cartoes),
    membros,
    hoje,
  })
  const maiorCarga = Math.max(1, ...relatorio.membros.map((item) => item.dias))
  const contribuicao = contribuicaoDoGrupo(grupo, hoje)

  async function copiar() {
    try {
      await navigator.clipboard.writeText(
        `${textoDoRelatorio(relatorio, { grupo: grupo.nome, membroDe, hoje })}\n\n${textoDaContribuicao(contribuicao)}`,
      )
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      // Sem área de transferência: dá para imprimir
    }
  }

  function imprimir() {
    document.body.classList.add('imprimindo-relatorio')
    window.addEventListener(
      'afterprint',
      () => document.body.classList.remove('imprimindo-relatorio'),
      { once: true },
    )
    window.print()
  }

  if (!relatorio.total) {
    return (
      <p className="comu-nota">
        Ainda não há tarefas para o relatório. Crie as sprints e as tarefas no
        Cronograma (ou no Quadro) e ele se monta sozinho.
      </p>
    )
  }

  return (
    <article className="rel" aria-labelledby="rel-titulo">
      <header className="rel-topo">
        <div>
          <h3 id="rel-titulo">Relatório · {grupo.nome}</h3>
          <p className="comu-nota">
            Gerado em {hoje.toLocaleDateString('pt-BR')} a partir do Gantt e do
            Quadro.
          </p>
        </div>
        <div className="rel-acoes">
          <button type="button" className="comu-botao" onClick={copiar}>
            {copiado ? 'Copiado!' : 'Copiar em texto'}
          </button>
          <button
            type="button"
            className="comu-botao comu-botao-forte"
            onClick={imprimir}
          >
            Imprimir / PDF
          </button>
        </div>
      </header>

      <div className="rel-numeros">
        <div className="rel-numero rel-anel-caixa">
          <span
            className="rel-anel"
            style={{ '--porcento': relatorio.porcento }}
            role="img"
            aria-label={`${relatorio.porcento}% feito`}
          >
            <strong>{relatorio.porcento}%</strong>
          </span>
          <span>do trabalho feito</span>
        </div>
        <div className="rel-numero">
          <strong>
            {relatorio.feitas}
            <small>/{relatorio.total}</small>
          </strong>
          <span>tarefas feitas</span>
        </div>
        <div className="rel-numero">
          <strong>{relatorio.fazendo}</strong>
          <span>em andamento</span>
        </div>
        <div
          className={`rel-numero${relatorio.atrasadas ? ' rel-alerta' : ''}`}
        >
          <strong>{relatorio.atrasadas}</strong>
          <span>{relatorio.atrasadas === 1 ? 'atrasada' : 'atrasadas'}</span>
        </div>
        {relatorio.sprintAtual && (
          <div className="rel-numero">
            {relatorio.sprintAtual.diasRestantes ? (
              <>
                <strong>{relatorio.sprintAtual.diasRestantes}</strong>
                <span>
                  {relatorio.sprintAtual.diasRestantes === 1 ? 'dia' : 'dias'}{' '}
                  para acabar a {relatorio.sprintAtual.sprint.nome}
                </span>
              </>
            ) : (
              <>
                <strong>Hoje</strong>
                <span>
                  é o último dia da {relatorio.sprintAtual.sprint.nome}
                </span>
              </>
            )}
          </div>
        )}
      </div>

      <CronogramaDoProjeto grupo={grupo} membros={membros} hoje={hoje} />

      {relatorio.burndown && <Burndown burndown={relatorio.burndown} />}

      {relatorio.sprints.length > 0 && (
        <section className="rel-secao" aria-labelledby="rel-sprints">
          <h4 id="rel-sprints">Sprints</h4>
          <ul className="rel-lista">
            {relatorio.sprints.map((item) => (
              <li key={item.sprint.id} className="rel-linha">
                <span className="rel-linha-nome">
                  <strong>{item.sprint.nome}</strong>
                  <small>
                    {curta(item.sprint.inicio)}–{curta(item.sprint.fim)} ·{' '}
                    {item.dias} dias
                  </small>
                </span>
                <Barra
                  feitas={item.feitas}
                  fazendo={item.fazendo}
                  total={item.total}
                />
                <span className="rel-linha-conta">
                  {item.feitas}/{item.total}
                </span>
                <span className={`rel-situacao rel-${item.situacao}`}>
                  {SITUACAO[item.situacao]}
                  {item.atrasadas > 0 && ` · ${item.atrasadas} atrasada(s)`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rel-secao" aria-labelledby="rel-pessoas">
        <h4 id="rel-pessoas">Integrantes</h4>
        <ul className="rel-lista">
          {relatorio.membros.map((item) => (
            <li
              key={item.membro.id}
              className={`rel-linha materia-cor-${item.membro.cor}`}
            >
              <span className="rel-linha-nome">
                <strong>
                  <span className="gantt-bolinha" aria-hidden="true" />{' '}
                  {item.membro.nome}
                </strong>
                <small>
                  {item.fazendo} em andamento
                  {item.atrasadas > 0 && ` · ${item.atrasadas} atrasada(s)`}
                </small>
              </span>
              <Barra
                feitas={item.feitas}
                fazendo={item.fazendo}
                total={item.total}
              />
              <span className="rel-linha-conta">
                {item.feitas}/{item.total}
              </span>
              <span
                className="rel-carga"
                title={`${item.dias} dias de trabalho somando as tarefas`}
              >
                <span
                  className="rel-carga-barra"
                  style={{ width: `${(item.dias / maiorCarga) * 100}%` }}
                />
                <small>{item.dias} dias</small>
              </span>
            </li>
          ))}
        </ul>
        <p className="comu-nota rel-legenda">
          <span className="rel-chave rel-chave-feita" /> feitas
          <span className="rel-chave rel-chave-fazendo" /> em andamento · a
          carga soma os dias de cada tarefa (do início ao prazo).
        </p>
      </section>

      <section className="rel-secao" aria-labelledby="rel-contribuicao">
        <h4 id="rel-contribuicao">Contribuição de cada integrante</h4>
        <div className="contrib-rolagem">
          <table className="contrib">
            <thead>
              <tr>
                <th scope="col">Integrante</th>
                <th scope="col">Feitas</th>
                <th
                  scope="col"
                  title="Do que o grupo entregou (tarefa em dupla conta metade para cada)"
                >
                  Parte
                </th>
                <th scope="col" title="Marcadas como feitas até o dia do prazo">
                  No prazo
                </th>
                <th scope="col">Atrasadas</th>
                <th scope="col" title="Tarefas que a pessoa criou">
                  Criou
                </th>
                <th scope="col" title="Recados e respostas">
                  Recados
                </th>
                <th scope="col" title="Enquetes em que votou">
                  Votos
                </th>
              </tr>
            </thead>
            <tbody>
              {contribuicao.map((item) => (
                <tr key={item.membro.id}>
                  <th scope="row">
                    <span className="contrib-nome">
                      <IniciaisDeQuemFaz
                        quem={{ tipo: 'um', membros: [item.membro] }}
                      />
                      {item.membro.nome}
                    </span>
                  </th>
                  <td>
                    {item.feitas}
                    <small>de {item.tarefas}</small>
                  </td>
                  <td>{item.parte}%</td>
                  <td>
                    {item.pontualidade === null ? '—' : `${item.pontualidade}%`}
                    {item.comPrazo > 0 && (
                      <small>
                        {item.noPrazo} de {item.comPrazo}
                      </small>
                    )}
                  </td>
                  <td>{item.atrasadas}</td>
                  <td>{item.criadas}</td>
                  <td>{item.mensagens}</td>
                  <td>{item.votos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="comu-nota">
          “Parte”: quanto do que o grupo entregou é de cada um (tarefa feita em
          dupla conta metade para cada). “No prazo”: marcada como feita até o
          dia do prazo. Vai junto no “Copiar em texto” e na impressão.
        </p>
      </section>

      {relatorio.atrasadasLista.length > 0 && (
        <section className="rel-secao" aria-labelledby="rel-atrasadas">
          <h4 id="rel-atrasadas">Atrasadas</h4>
          <ul className="rel-atrasadas">
            {relatorio.atrasadasLista.map((cartao) => (
              <li key={cartao.id}>
                <strong>{cartao.titulo}</strong>
                <span>
                  prazo {curta(cartao.prazo)}
                  {cartao.responsaveis.length > 0 &&
                    ` · ${cartao.responsaveis
                      .map((id) => membroDe(id)?.nome)
                      .filter(Boolean)
                      .join(', ')}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}

/**
 * Burndown: quantas tarefas faltam a cada dia (linha cheia, até hoje)
 * contra o ritmo ideal (tracejada), do começo ao fim do projeto.
 */
function Burndown({ burndown }) {
  const [foco, setFoco] = useState(null)
  const largura = 640
  const altura = 200
  const margem = { esquerda: 32, direita: 12, topo: 12, baixo: 26 }
  const dentroX = largura - margem.esquerda - margem.direita
  const dentroY = altura - margem.topo - margem.baixo
  const { pontos, total } = burndown
  const passo = dentroX / Math.max(1, pontos.length - 1)
  const x = (indice) => margem.esquerda + indice * passo
  const y = (valor) => margem.topo + dentroY - (valor / total) * dentroY
  const linha = (chave) =>
    pontos
      .map((ponto, indice) => [indice, ponto[chave]])
      .filter(([, valor]) => valor !== null)
      .map(
        ([indice, valor], ordem) =>
          `${ordem ? 'L' : 'M'}${x(indice).toFixed(1)},${y(valor).toFixed(1)}`,
      )
      .join(' ')
  const reais = pontos.filter((ponto) => ponto.restantes !== null)
  const ultimo = reais.at(-1)
  const marcas = [0, Math.round(total / 2), total].filter(
    (valor, indice, todos) => todos.indexOf(valor) === indice,
  )
  const pulo = Math.max(1, Math.ceil(pontos.length / 8))
  const atual = foco !== null ? pontos[foco] : null

  return (
    <section className="rel-secao" aria-labelledby="rel-burndown">
      <h4 id="rel-burndown">Burndown</h4>
      <p className="comu-nota">
        Quantas tarefas com prazo ainda faltam, dia a dia
        {ultimo
          ? `: hoje faltam ${ultimo.restantes} de ${total}, e o ideal seria ${ultimo.ideal}.`
          : '.'}
      </p>
      <div className="rel-grafico">
        <svg
          viewBox={`0 0 ${largura} ${altura}`}
          role="img"
          aria-label="Gráfico de burndown: tarefas restantes por dia, real e ideal"
          onMouseLeave={() => setFoco(null)}
        >
          {marcas.map((valor) => (
            <g key={valor}>
              <line
                x1={margem.esquerda}
                x2={largura - margem.direita}
                y1={y(valor)}
                y2={y(valor)}
                className="rel-grade"
              />
              <text
                x={margem.esquerda - 6}
                y={y(valor) + 3}
                textAnchor="end"
                className="rel-eixo"
              >
                {valor}
              </text>
            </g>
          ))}
          {pontos.map((ponto, indice) =>
            indice % pulo === 0 || indice === pontos.length - 1 ? (
              <text
                key={ponto.dia}
                x={x(indice)}
                y={altura - 8}
                textAnchor="middle"
                className="rel-eixo"
              >
                {curta(ponto.dia)}
              </text>
            ) : null,
          )}
          <path d={linha('ideal')} className="rel-ideal" />
          <path d={linha('restantes')} className="rel-real" />
          {ultimo && (
            <circle
              cx={x(pontos.indexOf(ultimo))}
              cy={y(ultimo.restantes)}
              r="4"
              className="rel-ponto"
            />
          )}
          {atual && (
            <line
              x1={x(foco)}
              x2={x(foco)}
              y1={margem.topo}
              y2={margem.topo + dentroY}
              className="rel-mira"
            />
          )}
          {/* Áreas de passar o mouse, uma por dia */}
          {pontos.map((ponto, indice) => (
            <rect
              key={`alvo-${ponto.dia}`}
              x={x(indice) - passo / 2}
              y={margem.topo}
              width={passo}
              height={dentroY}
              fill="transparent"
              onMouseEnter={() => setFoco(indice)}
            />
          ))}
        </svg>
        {atual && (
          <span
            className="rel-dica"
            style={{ left: `${(x(foco) / largura) * 100}%` }}
          >
            <strong>{curta(atual.dia)}</strong>
            {atual.restantes !== null && (
              <span>Faltavam {atual.restantes}</span>
            )}
            <span>Ideal {atual.ideal}</span>
          </span>
        )}
      </div>
      <p className="comu-nota rel-legenda">
        <span className="rel-chave rel-chave-real" /> Real
        <span className="rel-chave rel-chave-ideal" /> Ideal
      </p>
      <table className="so-leitor">
        <caption>Burndown por dia</caption>
        <thead>
          <tr>
            <th scope="col">Dia</th>
            <th scope="col">Faltavam</th>
            <th scope="col">Ideal</th>
          </tr>
        </thead>
        <tbody>
          {pontos.map((ponto) => (
            <tr key={ponto.dia}>
              <td>{curta(ponto.dia)}</td>
              <td>{ponto.restantes ?? '—'}</td>
              <td>{ponto.ideal}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

/**
 * O Gantt do projeto inteiro, simplificado para o relatório (e para
 * imprimir): cabe na largura, sem rolar; cada sprint com o progresso e as
 * tarefas embaixo, na cor de quem faz.
 */
function CronogramaDoProjeto({ grupo, membros, hoje }) {
  const gantt = montarGantt({
    sprints: vivos(grupo.sprints),
    cartoes: vivos(grupo.cartoes),
    hoje,
  })

  if (!gantt.tarefas.length) return null

  const pos = (coluna) => (coluna / gantt.dias) * 100
  const tamanho = (de, ate) => ((ate - de + 1) / gantt.dias) * 100
  // Posição dentro da área das barras (depois da coluna dos nomes)
  const naArea = (porcento) =>
    `calc(var(--relg-nome) + (100% - var(--relg-nome)) * ${porcento / 100})`
  const presentes = membros.filter((membro) =>
    gantt.tarefas.some((tarefa) =>
      tarefa.cartao.responsaveis.includes(membro.id),
    ),
  )

  return (
    <section className="rel-secao" aria-labelledby="rel-cronograma">
      <h4 id="rel-cronograma">Cronograma do projeto</h4>
      <div className="relg">
        {/* Divisas dos meses e hoje, de cima a baixo */}
        {gantt.meses.slice(1).map((mes) => (
          <span
            key={`divisa-${mes.ano}-${mes.mes}`}
            className="relg-divisa"
            style={{ left: naArea(pos(mes.de)) }}
            aria-hidden="true"
          />
        ))}
        <span
          className="relg-hoje"
          style={{ left: naArea(pos(gantt.hoje + 0.5)) }}
          aria-hidden="true"
        />

        <div className="relg-linha relg-cabeca">
          <span className="relg-nome">Sprints e tarefas</span>
          <span className="relg-trilho">
            {gantt.meses.map((mes) => (
              <span
                key={`mes-${mes.ano}-${mes.mes}`}
                className="relg-mes"
                style={{
                  left: `${pos(mes.de)}%`,
                  width: `${tamanho(mes.de, mes.ate)}%`,
                }}
              >
                {new Date(mes.ano, mes.mes, 1).toLocaleDateString('pt-BR', {
                  month: mes.ate - mes.de < 6 ? 'short' : 'long',
                })}
              </span>
            ))}
          </span>
        </div>

        {gantt.grupos.map((bloco) => {
          const porcento = bloco.total
            ? Math.round((bloco.feitas / bloco.total) * 100)
            : 0

          return (
            <div key={bloco.sprint?.id ?? 'fora'} className="relg-bloco">
              <div className="relg-linha relg-sprint">
                <span className="relg-nome">
                  <strong>{bloco.sprint?.nome ?? 'Fora das sprints'}</strong>
                  {bloco.total > 0 && <small>{porcento}%</small>}
                </span>
                <span className="relg-trilho">
                  {bloco.sprint && (
                    <span
                      className="relg-faixa"
                      style={{
                        left: `${pos(bloco.de)}%`,
                        width: `${tamanho(bloco.de, bloco.ate)}%`,
                        '--feito': `${porcento}%`,
                        ...(bloco.sprint.cor && {
                          '--cor-sprint': `var(--forte-${bloco.sprint.cor})`,
                        }),
                      }}
                    />
                  )}
                </span>
              </div>
              {bloco.tarefas.map((tarefa) => {
                const { cartao } = tarefa
                const quem = quemFaz(cartao, grupo.membros)
                const pintura = pinturaDaBarra(
                  quem,
                  cartao.coluna === 'fazendo',
                  bloco.sprint?.cor,
                )

                return (
                  <div key={cartao.id} className="relg-linha">
                    <span className="relg-nome relg-tarefa">
                      {cartao.titulo}
                    </span>
                    <span className="relg-trilho">
                      <span
                        className={`relg-barra ${pintura.className}${
                          tarefa.marco ? ' marco' : ''
                        }${cartao.coluna === 'feito' ? ' feita' : ''}`}
                        style={{
                          ...pintura.style,
                          ...(tarefa.marco
                            ? { left: `${pos(tarefa.ate + 0.5)}%` }
                            : {
                                left: `${pos(tarefa.de)}%`,
                                width: `${tamanho(tarefa.de, tarefa.ate)}%`,
                              }),
                        }}
                        title={`${cartao.titulo}: ${curta(cartao.inicio || cartao.prazo)} a ${curta(cartao.prazo)}`}
                      />
                      <IniciaisDeQuemFaz
                        quem={quem}
                        className="relg-quem"
                        style={{
                          left: `calc(${pos(tarefa.ate + (tarefa.marco ? 0.5 : 1))}% + ${tarefa.marco ? 8 : 3}px)`,
                        }}
                      />
                    </span>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
      <LegendaDeQuemFaz />
      <p className="comu-nota rel-legenda">
        {presentes.map((membro) => (
          <span
            key={membro.id}
            className={`relg-chave materia-cor-${membro.cor}`}
          >
            <span className="relg-chave-cor" /> {membro.nome}
          </span>
        ))}
        <span className="relg-chave">
          <span className="relg-chave-marco" /> entrega
        </span>
        <span className="relg-chave">
          <span className="relg-chave-hoje" /> hoje
        </span>
        · clara: feita
      </p>
    </section>
  )
}

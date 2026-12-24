import { useRef, useState } from 'react'
import { diaDe, montarGantt } from './gantt'
import { contribuicaoDoGrupo } from './contribuicao'
import { IniciaisDeQuemFaz, LegendaDeQuemFaz } from './MarcasDeQuemFaz'
import './colaboracao.css'
import { pinturaDaBarra, quemFaz } from './pinturaDeQuemFaz'
import { vivos } from './grupo'
import {
  SITUACAO,
  curvaSuave,
  encontrosDasCurvas,
  gerarRelatorio,
  pontosDaCurva,
} from './relatorio'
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
 * Relatório do grupo a partir do Gantt: números gerais, burnup, burndown,
 * cada sprint e cada integrante. O ícone de PDF, ao lado das vistas do Gantt
 * (`vistas`), baixa o relatório inteiro, pronto para entregar.
 */
export default function RelatorioDoGantt({ grupo, membros, membroDe, vistas }) {
  const artigo = useRef(null)
  const hoje = new Date()
  const relatorio = gerarRelatorio({
    sprints: vivos(grupo.sprints),
    cartoes: vivos(grupo.cartoes),
    membros,
    hoje,
  })
  const maiorCarga = Math.max(1, ...relatorio.membros.map((item) => item.dias))
  const contribuicao = contribuicaoDoGrupo(grupo, hoje)

  // O PDF: o relatório vai sozinho para uma janela de impressão (com as
  // mesmas cores, em modo claro), de onde se escolhe "Salvar como PDF". O
  // nome do arquivo sai do título: "Relatório - grupo - data"
  function baixarPdf() {
    const conteudo = artigo.current

    if (!conteudo) return

    const janela = window.open('', '_blank')

    // Janela bloqueada: imprime a própria página, só com o relatório
    if (!janela) {
      document.body.classList.add('imprimindo-relatorio')
      window.addEventListener(
        'afterprint',
        () => document.body.classList.remove('imprimindo-relatorio'),
        { once: true },
      )
      window.print()
      return
    }

    const raiz = document.documentElement
    const tema = raiz.dataset.tema === 'vidro' ? 'sobrio' : raiz.dataset.tema
    const estilos = [
      ...document.querySelectorAll('link[rel="stylesheet"], style'),
    ]
      .map((elemento) => elemento.outerHTML)
      .join('\n')
    const titulo = `Relatório - ${grupo.nome || 'grupo'} - ${hoje
      .toLocaleDateString('pt-BR')
      .replaceAll('/', '-')}`

    janela.document.open()
    janela.document.write(`<!doctype html>
<html lang="pt-BR" data-tema="${tema ?? ''}" data-modo="claro">
<head>
<meta charset="utf-8">
<base href="${document.baseURI}">
<title>${titulo.replace(/</g, '')}</title>
${estilos}
</head>
<body class="rel-impressao">${conteudo.outerHTML}</body>
</html>`)
    janela.document.close()

    const imprimirQuandoPronto = () => {
      janela.focus()
      janela.print()
      janela.addEventListener('afterprint', () => janela.close(), {
        once: true,
      })
    }

    // Espera as letras e as folhas de estilo carregarem
    if (janela.document.readyState === 'complete') {
      setTimeout(imprimirQuandoPronto, 300)
    } else {
      janela.addEventListener('load', () =>
        setTimeout(imprimirQuandoPronto, 300),
      )
    }
  }

  // A linha de cima: as vistas do Gantt e, logo depois do Relatório, o
  // ícone do PDF
  const barra = (
    <div className="rel-vistas">
      {vistas}
      {relatorio.total > 0 && (
        <button
          type="button"
          className="rel-pdf"
          aria-label="Baixar o relatório em PDF"
          title="Baixar PDF (o relatório completo, para entregar ou imprimir)"
          onClick={baixarPdf}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
            <path d="M14 3v5h5" />
            <path d="M12 11v6M9.5 14.5 12 17l2.5-2.5" />
          </svg>
          <span>PDF</span>
        </button>
      )}
    </div>
  )

  if (!relatorio.total) {
    return (
      <>
        {barra}
        <p className="comu-nota">
          Ainda não há tarefas para o relatório. Crie as sprints e as tarefas no
          Cronograma (ou no Quadro) e ele se monta sozinho.
        </p>
      </>
    )
  }

  return (
    <>
      {barra}
      <article className="rel" aria-labelledby="rel-titulo" ref={artigo}>
        <header className="rel-topo">
          <div>
            <h3 id="rel-titulo">Relatório · {grupo.nome}</h3>
            <p className="comu-nota">
              Gerado em {hoje.toLocaleDateString('pt-BR')} a partir do Gantt e
              do Quadro.
              {relatorio.burndown &&
                ` Período do projeto: ${curta(relatorio.burndown.de)} a ${curta(relatorio.burndown.ate)}.`}
            </p>
            <p className="comu-nota rel-integrantes">
              Integrantes:{' '}
              {membros
                .filter((membro) => !membro.saiu)
                .map((membro) => membro.nome)
                .join(', ')}
            </p>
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

        {/* Os dois gráficos juntos: no PDF, lado a lado */}
        {relatorio.burndown && (
          <div className="rel-graficos">
            <Burnup burndown={relatorio.burndown} />
            <Burndown burndown={relatorio.burndown} />
          </div>
        )}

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
                  <th
                    scope="col"
                    title="Marcadas como feitas até o dia do prazo"
                  >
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
                      {item.pontualidade === null
                        ? '—'
                        : `${item.pontualidade}%`}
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
            “Parte”: quanto do que o grupo entregou é de cada um (tarefa feita
            em dupla conta metade para cada). “No prazo”: marcada como feita até
            o dia do prazo. Vai junto no PDF.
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
    </>
  )
}

/** O número com uma casa, à brasileira (1,6), e inteiro sem casa. */
const umaCasa = (valor) =>
  Number.isInteger(valor)
    ? String(valor)
    : (Math.round(valor * 10) / 10).toLocaleString('pt-BR')

/** As cores dos gráficos (as mesmas em todos os temas, como no modelo). */
const COR = {
  planejado: '#5cb85c',
  real: '#d1492e',
  entregas: '#f0a33a',
}

/**
 * Gráfico de linhas do relatório (burnup e burndown): eixo "Demanda" de pé
 * e "Tempo" deitado, legenda em cima com bolinhas e grade leve. `series`:
 * [{ chave, nome, cor, encontraCom }]; com `encontraCom`, a linha ganha
 * bolinhas onde encontra a outra série. Os valores null (o futuro) não são
 * desenhados.
 */
function GraficoDoRelatorio({ id, titulo, resumo, pontos, series, maximo }) {
  const [foco, setFoco] = useState(null)
  const largura = 640
  const altura = 230
  const margem = { esquerda: 46, direita: 14, topo: 14, baixo: 40 }
  const dentroX = largura - margem.esquerda - margem.direita
  const dentroY = altura - margem.topo - margem.baixo
  // Grade em números inteiros: até 5 faixas
  const degrau = Math.max(1, Math.ceil(maximo / 5))
  const linhasDaGrade = Math.max(1, Math.ceil(maximo / degrau))
  const topo = degrau * linhasDaGrade
  const passo = dentroX / Math.max(1, pontos.length - 1)
  const x = (indice) => margem.esquerda + indice * passo
  const y = (valor) => margem.topo + dentroY - (valor / topo) * dentroY
  const valores = (chave) =>
    pontos
      .map((ponto, indice) => [indice, ponto[chave]])
      .filter(([, valor]) => valor !== null && valor !== undefined)
  // As linhas fluem como tendência: os dias parados viram um ponto só e a
  // curva passa suave entre eles (sem passar dos dados)
  const curva = (chave) => pontosDaCurva(valores(chave))
  const caminho = (chave) =>
    curvaSuave(curva(chave).map(([indice, valor]) => [x(indice), y(valor)]))
  const pulo = Math.max(1, Math.ceil(pontos.length / 8))
  const atual = foco !== null ? pontos[foco] : null

  return (
    <section className="rel-secao" aria-labelledby={id}>
      <h4 id={id}>{titulo}</h4>
      <p className="comu-nota">{resumo}</p>
      <div className="rel-grafico">
        <ul className="rel-legenda-topo" aria-hidden="true">
          {series.map((serie) => (
            <li key={serie.chave}>
              <span
                className="rel-legenda-bolinha"
                style={{ background: serie.cor }}
              />
              {serie.nome}
            </li>
          ))}
        </ul>
        <svg
          viewBox={`0 0 ${largura} ${altura}`}
          role="img"
          aria-label={`Gráfico de ${titulo.toLowerCase()}: ${series
            .map((serie) => serie.nome.toLowerCase())
            .join(', ')} ao longo do tempo`}
          onMouseLeave={() => setFoco(null)}
        >
          {/* Grade e números do eixo da demanda */}
          {Array.from({ length: linhasDaGrade + 1 }, (_, indice) => {
            const valor = degrau * indice

            return (
              <g key={indice}>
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
            )
          })}
          {pontos.map((ponto, indice) =>
            indice % pulo === 0 || indice === pontos.length - 1 ? (
              <text
                key={ponto.dia}
                x={x(indice)}
                y={margem.topo + dentroY + 14}
                textAnchor="middle"
                className="rel-eixo"
              >
                {curta(ponto.dia)}
              </text>
            ) : null,
          )}
          {/* Os eixos: Demanda (de pé) e Tempo (deitado), com setas */}
          <line
            x1={margem.esquerda}
            x2={margem.esquerda}
            y1={margem.topo + dentroY}
            y2={margem.topo - 4}
            className="rel-eixo-linha"
            markerEnd={`url(#${id}-seta)`}
          />
          <line
            x1={margem.esquerda}
            x2={largura - margem.direita + 4}
            y1={margem.topo + dentroY}
            y2={margem.topo + dentroY}
            className="rel-eixo-linha"
            markerEnd={`url(#${id}-seta)`}
          />
          <defs>
            <marker
              id={`${id}-seta`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M0,0 L10,5 L0,10 Z" className="rel-seta" />
            </marker>
          </defs>
          <text
            x={12}
            y={margem.topo + dentroY / 2}
            textAnchor="middle"
            transform={`rotate(-90 12 ${margem.topo + dentroY / 2})`}
            className="rel-eixo-nome"
          >
            DEMANDA
          </text>
          <text
            x={margem.esquerda + dentroX / 2}
            y={altura - 4}
            textAnchor="middle"
            className="rel-eixo-nome"
          >
            TEMPO
          </text>

          {series.map((serie) => (
            <path
              key={serie.chave}
              d={caminho(serie.chave)}
              className="rel-serie"
              style={{ stroke: serie.cor }}
            />
          ))}
          {/* Bolinhas só onde a linha marcada encontra a outra (o real
              cruza ou coincide com o planejado) */}
          {series
            .filter((serie) => serie.encontraCom)
            .flatMap((serie) =>
              encontrosDasCurvas(
                curva(serie.chave),
                curva(serie.encontraCom),
              ).map(({ posicao, valor }) => (
                <circle
                  key={`${serie.chave}-${posicao}`}
                  cx={x(posicao)}
                  cy={y(valor)}
                  r="4"
                  className="rel-marca"
                  style={{ fill: serie.cor }}
                />
              )),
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
            {series.map((serie) =>
              atual[serie.chave] === null ||
              atual[serie.chave] === undefined ? null : (
                <span key={serie.chave}>
                  {serie.nome} {umaCasa(atual[serie.chave])}
                </span>
              ),
            )}
          </span>
        )}
      </div>
      <table className="so-leitor">
        <caption>{titulo} por dia</caption>
        <thead>
          <tr>
            <th scope="col">Dia</th>
            {series.map((serie) => (
              <th key={serie.chave} scope="col">
                {serie.nome}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {pontos.map((ponto) => (
            <tr key={ponto.dia}>
              <td>{curta(ponto.dia)}</td>
              {series.map((serie) => (
                <td key={serie.chave}>
                  {ponto[serie.chave] === null
                    ? '—'
                    : umaCasa(ponto[serie.chave])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

/**
 * Burnup: as entregas (laranja) subindo até as demandas (vermelho, o escopo,
 * que pode crescer quando entram tarefas novas), com o planejado em reta
 * (verde), de zero até o escopo todo no fim.
 */
function Burnup({ burndown }) {
  const { burnup, total } = burndown
  const ultimo = burnup.filter((ponto) => ponto.feitas !== null).at(-1)

  return (
    <GraficoDoRelatorio
      id="rel-burnup"
      titulo="Burnup"
      resumo={
        ultimo
          ? `Quanto das demandas já foi entregue: até hoje, ${ultimo.feitas} de ${ultimo.demandas} tarefas; pelo planejado, já seriam ${umaCasa(ultimo.planejadas)}.`
          : 'Quanto das demandas já foi entregue, dia a dia.'
      }
      pontos={burnup}
      maximo={Math.max(total, ...burnup.map((ponto) => ponto.demandas ?? 0))}
      series={[
        { chave: 'feitas', nome: 'Entregas', cor: COR.entregas },
        { chave: 'demandas', nome: 'Demandas', cor: COR.real },
        { chave: 'planejadas', nome: 'Planejado', cor: COR.planejado },
      ]}
    />
  )
}

/**
 * Burndown: o que falta a cada dia (vermelho, real, com bolinhas) contra o
 * planejado em reta (verde), do total até zero no fim do projeto.
 */
function Burndown({ burndown }) {
  const { pontos, total } = burndown
  const ultimo = pontos.filter((ponto) => ponto.restantes !== null).at(-1)

  return (
    <GraficoDoRelatorio
      id="rel-burndown"
      titulo="Burndown"
      resumo={
        ultimo
          ? `Quantas tarefas com prazo ainda faltam: hoje faltam ${ultimo.restantes} de ${total}; pelo planejado, faltariam ${umaCasa(ultimo.ideal)}.`
          : 'Quantas tarefas com prazo ainda faltam, dia a dia.'
      }
      pontos={pontos}
      maximo={total}
      series={[
        { chave: 'ideal', nome: 'Planejado', cor: COR.planejado },
        {
          chave: 'restantes',
          nome: 'Real',
          cor: COR.real,
          encontraCom: 'ideal',
        },
      ]}
    />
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

import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import {
  chaveDoDia,
  desempenhoDoEstudo,
  textoDoDesempenho,
  textoDoTempo,
} from './estudo'
import { useEstudo } from './estudoStore'
import { MarcaDaMateria } from './JanelaDoBloco'
import ProgressoDoConteudo from './ProgressoDoConteudo'
import { formatarDia, nomeDoNivel, quandoRevisar, virgula } from './textos'
import './Estudo.css'

/** Quantas notas do histórico aparecem antes do "ver mais". */
const NO_HISTORICO = 15

function Numero({ rotulo, valor, detalhe }) {
  return (
    <div className="estudo-numero">
      <span className="estudo-numero-rotulo">{rotulo}</span>
      <strong>{valor}</strong>
      {detalhe && <span className="estudo-numero-detalhe">{detalhe}</span>}
    </div>
  )
}

/**
 * Acompanhamento do estudo: o nível médio, o progresso do conteúdo,
 * matéria, a evolução nas últimas semanas, os pontos fracos e o histórico
 * dos registros. No modo estudo fica no lugar da Comunidade.
 */
export default function Desempenho() {
  const estado = useEstudo()
  const hoje = chaveDoDia(new Date())
  const [todos, setTodos] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const dados = useMemo(() => desempenhoDoEstudo(estado, hoje), [estado, hoje])
  const {
    conteudo,
    geral,
    porMateria,
    fracos,
    vencidas,
    semanas,
    historico,
    tempo,
  } = dados

  const maiorSemana = Math.max(1, ...semanas.map((semana) => semana.minutos))

  async function copiar() {
    try {
      await navigator.clipboard.writeText(textoDoDesempenho(estado, hoje))
      setCopiado(true)
    } catch {
      setCopiado(false)
    }
  }

  if (!geral.notas && !tempo.total) {
    return (
      <div className="estudo-pagina">
        <h1 className="titulo-pagina">Acompanhamento</h1>
        <p className="subtitulo-pagina">
          Seu acompanhamento aparece aqui depois dos primeiros estudos.
        </p>
        <p className="estudo-aviso">
          Use o relógio de estudo no alto do menu e marque o nível de domínio de
          cada bloco no <Link to="/estudo/cronograma">Cronograma</Link> (ou de
          um tópico no <Link to="/estudo/quadro">Quadro</Link>) para ver sua
          evolução.
        </p>
      </div>
    )
  }

  return (
    <div className="estudo-pagina">
      <h1 className="titulo-pagina">Acompanhamento</h1>
      <div className="estudo-barra">
        <p className="subtitulo-pagina">
          O nível de domínio que você marca a cada estudo e revisão vira o mapa
          do que você já domina e do que precisa de mais estudo.
        </p>
        <button type="button" className="estudo-botao" onClick={copiar}>
          {copiado ? 'Relatório copiado' : 'Copiar relatório em texto'}
        </button>
      </div>

      <div className="estudo-numeros">
        <Numero
          rotulo="Nível médio"
          valor={`${virgula(geral.nivel)} de 5`}
          detalhe={`${geral.estudos} ${geral.estudos === 1 ? 'estudo' : 'estudos'} · ${geral.revisoes} ${geral.revisoes === 1 ? 'revisão' : 'revisões'}`}
        />
        <Numero
          rotulo="Tempo de estudo"
          valor={textoDoTempo(tempo.semana)}
          detalhe={`nesta semana · ${textoDoTempo(tempo.total)} no total`}
        />
        <Numero
          rotulo="Tópicos estudados"
          valor={`${geral.estudados} de ${geral.topicos}`}
        />
        <Numero
          rotulo="Dominados"
          valor={geral.dominados}
          detalhe="Avançado ou Dominado"
        />
        <Numero
          rotulo="Revisões vencidas"
          valor={vencidas.length}
          detalhe={vencidas.length ? 'entram primeiro no cronograma' : 'em dia'}
        />
      </div>

      <div className="estudo-desempenho-grade">
        <div className="estudo-coluna-larga">
          <ProgressoDoConteudo conteudo={conteudo} porMateria={porMateria} />

          <section className="secao-caixa" aria-labelledby="desempenho-fracos">
            <header>
              <h2 id="desempenho-fracos">Pontos fracos</h2>
              <p>
                Os tópicos de menor domínio: o rodízio dá mais blocos a eles.
              </p>
            </header>
            {fracos.length ? (
              <ul className="estudo-lista">
                {fracos.map((topico) => (
                  <li key={topico.id}>
                    <MarcaDaMateria materia={topico.materia} />
                    <span>
                      {topico.nome}
                      <small>
                        {topico.materia.nome} ·{' '}
                        {quandoRevisar(topico.proxima, hoje)}
                      </small>
                    </span>
                    <strong>{nomeDoNivel(topico.dominio)}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="estudo-dia-vazio">
                Nenhum tópico estudado abaixo de 8. Muito bem!
              </p>
            )}
          </section>
        </div>
        <div className="estudo-coluna-larga">
          <section className="secao-caixa" aria-labelledby="desempenho-semanas">
            <header>
              <h2 id="desempenho-semanas">Últimas 8 semanas</h2>
              <p>
                Nível médio de cada semana, de 1 a 5, e quantos registros foram.
              </p>
            </header>
            <ol className="estudo-colunas">
              {semanas.map((semana) => (
                <li
                  key={semana.inicio}
                  title={
                    semana.quantas
                      ? `Semana de ${formatarDia(semana.inicio)}: nível médio ${virgula(semana.nivel)} em ${semana.quantas} ${semana.quantas === 1 ? 'registro' : 'registros'}`
                      : `Semana de ${formatarDia(semana.inicio)}: sem registros`
                  }
                >
                  <span className="estudo-colunas-valor">
                    {semana.quantas ? virgula(semana.nivel) : ''}
                  </span>
                  <span className="estudo-colunas-area">
                    <span
                      className="estudo-colunas-media"
                      style={{ height: `${((semana.nivel ?? 0) / 5) * 100}%` }}
                    />
                  </span>
                  <span className="estudo-colunas-rotulo">
                    {semana.inicio.slice(8, 10)}/{semana.inicio.slice(5, 7)}
                    <small>
                      {semana.quantas
                        ? `${semana.quantas} ${semana.quantas === 1 ? 'registro' : 'registros'}`
                        : '—'}
                    </small>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="secao-caixa" aria-labelledby="desempenho-tempo">
            <header>
              <h2 id="desempenho-tempo">Tempo de estudo</h2>
              <p>
                Contado pelo relógio de estudo, por semana. Hoje:{' '}
                {textoDoTempo(tempo.hoje)}.
              </p>
            </header>
            {tempo.total ? (
              <ol className="estudo-colunas">
                {semanas.map((semana) => (
                  <li
                    key={semana.inicio}
                    title={`Semana de ${formatarDia(semana.inicio)}: ${textoDoTempo(semana.minutos)} de estudo`}
                  >
                    <span className="estudo-colunas-valor">
                      {semana.minutos ? textoDoTempo(semana.minutos) : ''}
                    </span>
                    <span className="estudo-colunas-area">
                      <span
                        className="estudo-colunas-media"
                        style={{
                          height: `${(semana.minutos / maiorSemana) * 100}%`,
                        }}
                      />
                    </span>
                    <span className="estudo-colunas-rotulo">
                      {semana.inicio.slice(8, 10)}/{semana.inicio.slice(5, 7)}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="estudo-dia-vazio">
                Ligue o relógio no alto do menu enquanto estuda: o tempo de cada
                período de estudo aparece aqui.
              </p>
            )}
          </section>

          <section
            className="secao-caixa"
            aria-labelledby="desempenho-historico"
          >
            <header>
              <h2 id="desempenho-historico">Histórico</h2>
            </header>
            {!historico.length && (
              <p className="estudo-dia-vazio">
                Nenhum estudo registrado ainda.
              </p>
            )}
            {historico.length > 0 && (
              <table className="estudo-tabela">
                <thead>
                  <tr>
                    <th scope="col">Dia</th>
                    <th scope="col">Tópico</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Nível</th>
                  </tr>
                </thead>
                <tbody>
                  {(todos ? historico : historico.slice(0, NO_HISTORICO)).map(
                    (item) => (
                      <tr key={`${item.dia}${item.hora}${item.topico?.id}`}>
                        <td>{formatarDia(item.dia)}</td>
                        <td>
                          {item.topico?.nome}
                          <small>{item.topico?.materia.nome}</small>
                        </td>
                        <td>
                          <span className={`estudo-tipo-nota ${item.tipo}`}>
                            {item.tipo === 'estudo'
                              ? 'Estudo'
                              : item.tipo === 'parcial'
                                ? 'Parte'
                                : 'Revisão'}
                          </span>
                        </td>
                        <td>
                          {item.nota === null
                            ? 'em estudo'
                            : nomeDoNivel(item.nota)}
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            )}
            {historico.length > NO_HISTORICO && (
              <button
                type="button"
                className="estudo-botao"
                onClick={() => setTodos((atual) => !atual)}
              >
                {todos ? 'Ver menos' : `Ver todas (${historico.length})`}
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

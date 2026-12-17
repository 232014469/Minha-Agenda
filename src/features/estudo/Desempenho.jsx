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
import { formatarDia, quandoRevisar, virgula } from './textos'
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
 * Acompanhamento do estudo: a média das revisões, o domínio de cada
 * matéria, a evolução nas últimas semanas, os pontos fracos e o histórico
 * das notas. No modo estudo fica no lugar da Comunidade.
 */
export default function Desempenho() {
  const estado = useEstudo()
  const hoje = chaveDoDia(new Date())
  const [todos, setTodos] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const dados = useMemo(() => desempenhoDoEstudo(estado, hoje), [estado, hoje])
  const { geral, porMateria, fracos, vencidas, semanas, historico, tempo } =
    dados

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
          Seu acompanhamento aparece aqui depois das primeiras revisões.
        </p>
        <p className="estudo-aviso">
          Use o relógio de estudo no alto do menu e registre a nota de cada
          bloco no <Link to="/estudo/cronograma">Cronograma</Link> (ou de um
          tópico no <Link to="/estudo/quadro">Quadro</Link>) para ver sua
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
          Suas notas de revisão viram o mapa do que você já domina e do que
          precisa de mais estudo.
        </p>
        <button type="button" className="estudo-botao" onClick={copiar}>
          {copiado ? 'Relatório copiado' : 'Copiar relatório em texto'}
        </button>
      </div>

      <div className="estudo-numeros">
        <Numero
          rotulo="Média das revisões"
          valor={virgula(geral.media)}
          detalhe={`${geral.notas} ${geral.notas === 1 ? 'nota' : 'notas'}`}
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
          detalhe="domínio 8+"
        />
        <Numero
          rotulo="Revisões vencidas"
          valor={vencidas.length}
          detalhe={vencidas.length ? 'entram primeiro no cronograma' : 'em dia'}
        />
      </div>

      <div className="estudo-desempenho-grade">
        <div className="estudo-coluna-larga">
          <section
            className="secao-caixa"
            aria-labelledby="desempenho-materias"
          >
            <header>
              <h2 id="desempenho-materias">Domínio por matéria</h2>
              <p>Média dos tópicos já estudados, de 0 a 10.</p>
            </header>
            <ul className="estudo-barras">
              {porMateria.map((item) => (
                <li key={item.materia.id}>
                  <span className="estudo-barras-nome">
                    <MarcaDaMateria materia={item.materia} />
                    {item.materia.nome}
                  </span>
                  <span
                    className="estudo-barras-trilho"
                    role="img"
                    aria-label={`${item.materia.nome}: domínio ${virgula(item.dominio)} de 10`}
                    title={`${item.estudados} de ${item.total} tópicos estudados · ${item.dominados} dominados`}
                  >
                    <span style={{ width: `${(item.dominio ?? 0) * 10}%` }} />
                  </span>
                  <span className="estudo-barras-valor">
                    {virgula(item.dominio)}
                    <small>
                      {item.estudados}/{item.total}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          </section>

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
                    <strong>{virgula(topico.dominio)}</strong>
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
                Média das notas de cada semana, de 0 a 10, e quantas revisões
                foram.
              </p>
            </header>
            <ol className="estudo-colunas">
              {semanas.map((semana) => (
                <li
                  key={semana.inicio}
                  title={
                    semana.quantas
                      ? `Semana de ${formatarDia(semana.inicio)}: média ${virgula(semana.media)} em ${semana.quantas} ${semana.quantas === 1 ? 'revisão' : 'revisões'}`
                      : `Semana de ${formatarDia(semana.inicio)}: sem revisões`
                  }
                >
                  <span className="estudo-colunas-valor">
                    {semana.quantas ? virgula(semana.media) : ''}
                  </span>
                  <span className="estudo-colunas-area">
                    <span
                      className="estudo-colunas-media"
                      style={{ height: `${(semana.media ?? 0) * 10}%` }}
                    />
                  </span>
                  <span className="estudo-colunas-rotulo">
                    {semana.inicio.slice(8, 10)}/{semana.inicio.slice(5, 7)}
                    <small>
                      {semana.quantas
                        ? `${semana.quantas} ${semana.quantas === 1 ? 'rev.' : 'revs.'}`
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
              <h2 id="desempenho-historico">Histórico das revisões</h2>
            </header>
            {!historico.length && (
              <p className="estudo-dia-vazio">
                Nenhuma revisão registrada ainda.
              </p>
            )}
            {historico.length > 0 && (
              <table className="estudo-tabela">
                <thead>
                  <tr>
                    <th scope="col">Dia</th>
                    <th scope="col">Tópico</th>
                    <th scope="col">Nota</th>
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
                        <td>{virgula(item.nota)}</td>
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

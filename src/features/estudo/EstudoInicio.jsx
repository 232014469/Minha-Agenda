import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import {
  TIPOS_DE_OBJETIVO,
  chaveDoDia,
  desempenhoDoEstudo,
  diasParaAProva,
  nivelMedio,
  textoDoTempo,
  montarCronograma,
  idDoBloco,
  segundaDe,
  somarDias,
} from './estudo'
import { useEstudo } from './estudoStore'
import { CartaoDoBloco, JanelaDoBloco, MarcaDaMateria } from './JanelaDoBloco'
import { nomeDoNivel, quandoRevisar, textoDaContagem, virgula } from './textos'
import './Estudo.css'

/** Primeiros passos de quem acabou de escolher o modo estudo. */
function PrimeirosPassos({ temMaterias, temHorarios }) {
  return (
    <section className="secao-caixa" aria-labelledby="estudo-passos">
      <header>
        <h2 id="estudo-passos">Para começar</h2>
        <p>Dois passos e o rodízio monta seu cronograma sozinho.</p>
      </header>
      <ol className="estudo-passos">
        <li className={temMaterias ? 'feito' : ''}>
          <strong>Cadastre as matérias e os tópicos</strong>
          <span>Cole o conteúdo do edital: cada linha vira um tópico.</span>
          {!temMaterias && (
            <Link className="estudo-botao principal" to="/estudo/materias">
              Ir para Matérias
            </Link>
          )}
        </li>
        <li className={temHorarios ? 'feito' : ''}>
          <strong>Conte seus horários livres</strong>
          <span>
            Pinte as horas livres da semana; elas viram blocos de estudo.
          </span>
          {!temHorarios && (
            <Link className="estudo-botao principal" to="/estudo/cronograma">
              Ir para o Cronograma
            </Link>
          )}
        </li>
      </ol>
    </section>
  )
}

/**
 * Início do modo estudo: o objetivo e quanto falta para a prova, os blocos
 * de hoje (para marcar o nível de domínio), as revisões vencidas, os pontos fracos
 * e o resumo da semana.
 */
export default function EstudoInicio() {
  const estado = useEstudo()
  const hoje = chaveDoDia(new Date())
  const [aberto, setAberto] = useState(null)
  const segunda = segundaDe(hoje)

  const semana = useMemo(
    () =>
      montarCronograma(estado, {
        de: segunda,
        ate: somarDias(segunda, 6),
        hoje,
      }),
    [estado, segunda, hoje],
  )
  const desempenho = useMemo(
    () => desempenhoDoEstudo(estado, hoje),
    [estado, hoje],
  )

  const deHoje = semana.filter((bloco) => bloco.dia === hoje)
  const ateHoje = semana.filter(
    (bloco) => bloco.dia <= hoje && !bloco.livre && !bloco.avulso,
  )
  const feitosNaSemana = ateHoje.filter((bloco) => bloco.feito).length
  // Cada tópico concluído (com nível) conta; as partes não têm nível
  const notasDaSemana = semana.flatMap((periodo) =>
    periodo.registros
      .filter((registro) => registro.tipo === 'concluido')
      .map((registro) => registro.nota),
  )
  const mediaDaSemana = notasDaSemana.length
    ? Math.round(
        (notasDaSemana.reduce((soma, nota) => soma + nota, 0) /
          notasDaSemana.length) *
          10,
      ) / 10
    : null
  const temMaterias = estado.materias.some((materia) => materia.topicos.length)
  const temHorarios = estado.horarios.semana.some((horas) => horas.length)
  const dias = diasParaAProva(estado, hoje)
  const tipo = TIPOS_DE_OBJETIVO.find(
    (opcao) => opcao.id === estado.objetivo.tipo,
  )

  // A janela aberta acompanha o período (os registros mudam com ela aberta)
  const blocoAberto = aberto
    ? semana.find((bloco) => idDoBloco(bloco) === aberto.id)
    : null

  return (
    <div className="estudo-pagina">
      <h1 className="titulo-pagina">Início</h1>
      <p className="subtitulo-pagina">
        {estado.objetivo.nome || tipo?.nome}
        {dias !== null && ` · ${textoDaContagem(dias)}`}
        {estado.objetivo.banca && ` · banca ${estado.objetivo.banca}`}
      </p>

      {(!temMaterias || !temHorarios) && (
        <PrimeirosPassos temMaterias={temMaterias} temHorarios={temHorarios} />
      )}

      <div className="estudo-inicio-grade">
        <section
          className="secao-caixa estudo-hoje"
          aria-labelledby="estudo-hoje"
        >
          <header>
            <h2 id="estudo-hoje">Hoje</h2>
            <p>
              Clique no período para ver por onde seguir e registrar o que
              estudou: o tópico que terminou (com o nível) ou a parte que deu
              tempo.
            </p>
          </header>
          {deHoje.length ? (
            <div className="estudo-blocos-de-hoje">
              {deHoje.map((bloco) => (
                <CartaoDoBloco
                  key={idDoBloco(bloco)}
                  bloco={bloco}
                  aoAbrir={(item, origem) =>
                    setAberto({ id: idDoBloco(item), origem })
                  }
                />
              ))}
            </div>
          ) : (
            <p className="estudo-dia-vazio">
              Nenhum horário de estudo hoje.{' '}
              <Link to="/estudo/cronograma">Ver o cronograma</Link>
            </p>
          )}
        </section>

        <section className="secao-caixa" aria-labelledby="estudo-semana">
          <header>
            <h2 id="estudo-semana">Esta semana</h2>
          </header>
          <div className="estudo-numeros compacto">
            <div className="estudo-numero">
              <span className="estudo-numero-rotulo">Períodos com estudo</span>
              <strong>
                {feitosNaSemana} de {ateHoje.length}
              </strong>
              <span className="estudo-numero-detalhe">até hoje</span>
            </div>
            <div className="estudo-numero">
              <span className="estudo-numero-rotulo">Tempo de estudo</span>
              <strong>{textoDoTempo(desempenho.tempo.semana)}</strong>
              <span className="estudo-numero-detalhe">
                {textoDoTempo(desempenho.tempo.hoje)} hoje
              </span>
            </div>
            <div className="estudo-numero">
              <span className="estudo-numero-rotulo">Nível médio</span>
              <strong>
                {mediaDaSemana === null
                  ? '—'
                  : `${virgula(nivelMedio(mediaDaSemana))} de 5`}
              </strong>
              <span className="estudo-numero-detalhe">
                {notasDaSemana.length}{' '}
                {notasDaSemana.length === 1 ? 'registro' : 'registros'}
              </span>
            </div>
          </div>
        </section>

        <section className="secao-caixa" aria-labelledby="estudo-vencidas">
          <header>
            <h2 id="estudo-vencidas">Revisões vencidas</h2>
            <p>Puxam a matéria do dia e vêm primeiro nas sugestões.</p>
          </header>
          {desempenho.vencidas.length ? (
            <ul className="estudo-lista">
              {desempenho.vencidas.slice(0, 6).map((topico) => (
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
            <p className="estudo-dia-vazio">Nenhuma revisão atrasada.</p>
          )}
        </section>

        <section className="secao-caixa" aria-labelledby="estudo-fracos">
          <header>
            <h2 id="estudo-fracos">Pontos fracos</h2>
            <p>
              Menor domínio primeiro.{' '}
              <Link to="/estudo/acompanhamento">Ver o acompanhamento</Link>
            </p>
          </header>
          {desempenho.fracos.length ? (
            <ul className="estudo-lista">
              {desempenho.fracos.slice(0, 5).map((topico) => (
                <li key={topico.id}>
                  <MarcaDaMateria materia={topico.materia} />
                  <span>
                    {topico.nome}
                    <small>{topico.materia.nome}</small>
                  </span>
                  <strong>{nomeDoNivel(topico.dominio)}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="estudo-dia-vazio">
              Aparecem aqui depois dos primeiros estudos.
            </p>
          )}
        </section>
      </div>

      {blocoAberto && (
        <JanelaDoBloco
          bloco={blocoAberto}
          origem={aberto.origem}
          estado={estado}
          hoje={hoje}
          aoFechar={() => setAberto(null)}
        />
      )}
    </div>
  )
}

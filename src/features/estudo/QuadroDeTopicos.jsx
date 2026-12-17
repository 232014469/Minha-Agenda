import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import {
  apagarNota,
  chaveDoDia,
  registrarNota,
  topicosComSituacao,
} from './estudo'
import { alterarEstudo, useEstudo } from './estudoStore'
import { CampoDeNota, MarcaDaMateria } from './JanelaDoBloco'
import { formatarDia, quandoRevisar, virgula } from './textos'
import './Estudo.css'

const COLUNAS = [
  {
    id: 'novo',
    nome: 'A estudar',
    dica: 'Ainda sem nota',
  },
  {
    id: 'revisao',
    nome: 'Em revisão',
    dica: 'Domínio abaixo de 8',
  },
  {
    id: 'dominado',
    nome: 'Dominado',
    dica: 'Domínio 8 ou mais (volta para revisão espaçada)',
  },
]

/**
 * Janela de um tópico: registrar uma nota fora do cronograma (estudou por
 * conta) e ver as notas que já teve.
 */
function JanelaDoTopico({ topico, origem, hoje, aoFechar }) {
  const [nota, setNota] = useState(7)
  const [dia, setDia] = useState(hoje)

  return (
    <JanelaNaPagina
      origem={origem}
      largura={380}
      rotulo="Tópico"
      className="estudo-janela"
      aoFechar={aoFechar}
    >
      {(fechar) => (
        <div className="estudo-janela-corpo">
          <header>
            <p className="estudo-janela-quando">{topico.materia.nome}</p>
            <h2>
              <MarcaDaMateria materia={topico.materia} />
              {topico.nome}
            </h2>
            <p className="estudo-janela-materia">
              Domínio {virgula(topico.dominio)} ·{' '}
              {quandoRevisar(topico.proxima, hoje)}
            </p>
          </header>

          <section className="estudo-janela-parte">
            <h3>
              {topico.status === 'novo'
                ? 'Registrar o estudo'
                : 'Registrar uma revisão'}
            </h3>
            <label className="campo" htmlFor="topico-dia">
              Dia
              <input
                id="topico-dia"
                type="date"
                max={hoje}
                value={dia}
                onChange={(evento) => setDia(evento.target.value)}
              />
            </label>
            <CampoDeNota
              id="topico-nota"
              valor={nota}
              aoMudar={setNota}
              estudo={topico.status === 'novo'}
            />
            <div className="estudo-acoes">
              <button
                type="button"
                className="estudo-botao principal"
                disabled={!dia || dia > hoje}
                onClick={() =>
                  fechar(() =>
                    alterarEstudo((atual) =>
                      registrarNota(atual, { dia, topico: topico.id, nota }),
                    ),
                  )
                }
              >
                Registrar nota
              </button>
            </div>
          </section>

          {topico.notas.length > 0 && (
            <section className="estudo-janela-parte">
              <h3>Notas anteriores</h3>
              <ul className="estudo-notas-do-topico">
                {[...topico.notas].reverse().map((item) => (
                  <li key={`${item.dia}${item.hora}`}>
                    <span>
                      {formatarDia(item.dia)}
                      {item.hora && ` · ${item.hora}`}
                    </span>
                    <strong>{virgula(item.nota)}</strong>
                    <button
                      type="button"
                      className="estudo-icone-botao"
                      aria-label={`Apagar a nota de ${formatarDia(item.dia)}`}
                      title="Apagar"
                      onClick={() =>
                        alterarEstudo((atual) =>
                          apagarNota(atual, {
                            dia: item.dia,
                            hora: item.hora,
                            topico: topico.id,
                          }),
                        )
                      }
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <button
            type="button"
            className="estudo-fechar"
            aria-label="Fechar"
            onClick={() => fechar()}
          >
            ×
          </button>
        </div>
      )}
    </JanelaNaPagina>
  )
}

/**
 * Quadro dos tópicos, no lugar do quadro de entregas: cada tópico anda de
 * "A estudar" para "Em revisão" e "Dominado" conforme as notas.
 */
export default function QuadroDeTopicos() {
  const estado = useEstudo()
  const hoje = chaveDoDia(new Date())
  const [filtro, setFiltro] = useState('todas')
  const [aberto, setAberto] = useState(null)

  const topicos = useMemo(
    () => topicosComSituacao(estado, hoje),
    [estado, hoje],
  )
  const visiveis = topicos.filter(
    (topico) => filtro === 'todas' || topico.materia.id === filtro,
  )
  // A janela aberta acompanha as notas registradas nela
  const topicoAberto = aberto
    ? topicos.find((topico) => topico.id === aberto.id)
    : null

  return (
    <div className="estudo-pagina">
      <h1 className="titulo-pagina">Quadro</h1>
      <p className="subtitulo-pagina">
        Seus tópicos, do que falta estudar ao que você já domina. Clique num
        tópico para registrar o estudo ou uma revisão feitos fora do cronograma
        (a revisão vem sempre depois do estudo).
      </p>

      {!estado.materias.length ? (
        <p className="estudo-aviso">
          Ainda não há tópicos.{' '}
          <Link to="/estudo/materias">Cadastre suas matérias</Link> e cole o
          conteúdo do edital.
        </p>
      ) : (
        <>
          <div className="abas" role="group" aria-label="Filtrar por matéria">
            <button
              type="button"
              aria-pressed={filtro === 'todas'}
              onClick={() => setFiltro('todas')}
            >
              Todas
            </button>
            {estado.materias.map((materia) => (
              <button
                key={materia.id}
                type="button"
                aria-pressed={filtro === materia.id}
                onClick={() => setFiltro(materia.id)}
              >
                <MarcaDaMateria materia={materia} />
                {materia.nome}
              </button>
            ))}
          </div>

          <div className="estudo-quadro">
            {COLUNAS.map((coluna) => {
              const daColuna = visiveis.filter(
                (topico) => topico.status === coluna.id,
              )

              return (
                <section
                  key={coluna.id}
                  className={`estudo-coluna ${coluna.id}`}
                  aria-labelledby={`coluna-${coluna.id}`}
                >
                  <header>
                    <h2 id={`coluna-${coluna.id}`}>
                      {coluna.nome}{' '}
                      <span className="estudo-contagem">{daColuna.length}</span>
                    </h2>
                    <p>{coluna.dica}</p>
                  </header>
                  {daColuna.map((topico) => (
                    <button
                      key={topico.id}
                      type="button"
                      className={`estudo-topico materia-cor-${topico.materia.cor}${
                        topico.vencida ? ' vencida' : ''
                      }`}
                      onClick={(evento) =>
                        setAberto({
                          id: topico.id,
                          origem: evento.currentTarget.getBoundingClientRect(),
                        })
                      }
                    >
                      <span className="estudo-topico-nome">{topico.nome}</span>
                      <span className="estudo-topico-materia">
                        {topico.materia.nome}
                      </span>
                      {topico.status !== 'novo' && (
                        <span className="estudo-topico-rodape">
                          <span
                            className="estudo-dominio"
                            role="img"
                            aria-label={`Domínio ${virgula(topico.dominio)} de 10`}
                          >
                            <span
                              style={{ width: `${topico.dominio * 10}%` }}
                            />
                          </span>
                          <strong>{virgula(topico.dominio)}</strong>
                          <span
                            className={topico.vencida ? 'estudo-atrasada' : ''}
                          >
                            {quandoRevisar(topico.proxima, hoje)}
                          </span>
                        </span>
                      )}
                    </button>
                  ))}
                  {!daColuna.length && (
                    <p className="estudo-dia-vazio">Nenhum tópico</p>
                  )}
                </section>
              )
            })}
          </div>
        </>
      )}

      {topicoAberto && (
        <JanelaDoTopico
          topico={topicoAberto}
          origem={aberto.origem}
          hoje={hoje}
          aoFechar={() => setAberto(null)}
        />
      )}
    </div>
  )
}

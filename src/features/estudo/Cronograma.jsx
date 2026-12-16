import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import RostoDoBalanco from '../../shared/components/RostoDoBalanco'
import {
  DIAS_DA_SEMANA,
  DURACOES,
  balancoDoEstudo,
  chaveDoDia,
  montarCronograma,
  segundaDe,
  somarDias,
} from './estudo'
import { alterarEstudo, useEstudo } from './estudoStore'
import { CartaoDoBloco, JanelaDoBloco } from './JanelaDoBloco'
import { formatarDia } from './textos'
import './Estudo.css'

const TEXTO_DO_BALANCO = {
  tudo: 'Todos os blocos do dia registrados',
  faltou: 'Ficou bloco sem registrar',
  bravo: 'Menos da metade dos blocos registrados',
}

/** Segunda a domingo, na ordem da tela (o estado guarda 0 = domingo). */
const ORDEM_DOS_DIAS = [1, 2, 3, 4, 5, 6, 0]

/**
 * Os horários fixos da semana: quanto dura cada bloco e em que horas cada
 * dia tem um bloco. O rodízio preenche esses horários com os tópicos.
 */
function HorariosDaSemana({ horarios, aoSalvar, aoCancelar }) {
  const [minutos, setMinutos] = useState(horarios.minutos)
  const [semana, setSemana] = useState(horarios.semana)
  const [nova, setNova] = useState([
    '19:00',
    '19:00',
    '19:00',
    '19:00',
    '19:00',
    '19:00',
    '19:00',
  ])

  function mudarDia(dia, horas) {
    setSemana((atual) =>
      atual.map((antigas, indice) =>
        indice === dia ? [...new Set(horas)].sort() : antigas,
      ),
    )
  }

  const total = semana.reduce((soma, horas) => soma + horas.length, 0)

  return (
    <form
      className="estudo-janela-corpo"
      onSubmit={(evento) => {
        evento.preventDefault()
        aoSalvar({ minutos, semana })
      }}
    >
      <header>
        <h2>Meus horários de estudo</h2>
        <p className="estudo-janela-materia">
          Os blocos fixos da semana. O rodízio escolhe o que estudar em cada um,
          e você pode mudar qualquer bloco depois.
        </p>
      </header>
      <label className="campo" htmlFor="horarios-duracao">
        Duração de cada bloco
        <select
          id="horarios-duracao"
          value={minutos}
          onChange={(evento) => setMinutos(Number(evento.target.value))}
        >
          {DURACOES.map((opcao) => (
            <option key={opcao} value={opcao}>
              {opcao < 60
                ? `${opcao} min`
                : `${Math.floor(opcao / 60)} h${opcao % 60 ? ` ${opcao % 60}` : ''}`}
            </option>
          ))}
        </select>
      </label>
      <ul className="estudo-horarios">
        {ORDEM_DOS_DIAS.map((dia) => (
          <li key={dia}>
            <span className="estudo-horarios-dia">{DIAS_DA_SEMANA[dia]}</span>
            <span className="estudo-horarios-lista">
              {semana[dia].map((hora) => (
                <button
                  key={hora}
                  type="button"
                  className="estudo-hora"
                  aria-label={`Tirar o bloco de ${DIAS_DA_SEMANA[dia]} às ${hora}`}
                  onClick={() =>
                    mudarDia(
                      dia,
                      semana[dia].filter((outra) => outra !== hora),
                    )
                  }
                >
                  {hora} <span aria-hidden="true">×</span>
                </button>
              ))}
            </span>
            <span className="estudo-horarios-novo">
              <input
                type="time"
                aria-label={`Novo horário de ${DIAS_DA_SEMANA[dia]}`}
                value={nova[dia]}
                onChange={(evento) =>
                  setNova((atual) =>
                    atual.map((hora, indice) =>
                      indice === dia ? evento.target.value : hora,
                    ),
                  )
                }
              />
              <button
                type="button"
                className="estudo-botao"
                disabled={!nova[dia]}
                onClick={() => mudarDia(dia, [...semana[dia], nova[dia]])}
              >
                + Bloco
              </button>
            </span>
          </li>
        ))}
      </ul>
      <p className="estudo-janela-materia">
        {total} {total === 1 ? 'bloco' : 'blocos'} por semana
      </p>
      <div className="estudo-acoes">
        <button type="submit" className="estudo-botao principal">
          Salvar horários
        </button>
        <button type="button" className="estudo-botao" onClick={aoCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

/**
 * Cronograma da semana: os blocos fixos, preenchidos pelo rodízio (o que
 * menos domina e as revisões vencidas vêm primeiro). Clicar num bloco
 * registra a nota ou muda o que estudar.
 */
export default function Cronograma() {
  const estado = useEstudo()
  const hoje = chaveDoDia(new Date())
  const [segunda, setSegunda] = useState(() => segundaDe(hoje))
  const [aberto, setAberto] = useState(null)
  const [editandoHorarios, setEditandoHorarios] = useState(null)

  const domingo = somarDias(segunda, 6)
  const blocos = useMemo(
    () => montarCronograma(estado, { de: segunda, ate: domingo, hoje }),
    [estado, segunda, domingo, hoje],
  )
  const dias = Array.from({ length: 7 }, (_, indice) =>
    somarDias(segunda, indice),
  )
  const semHorarios = estado.horarios.semana.every((horas) => !horas.length)

  return (
    <div className="estudo-pagina">
      <h1 className="titulo-pagina">Cronograma</h1>
      <p className="subtitulo-pagina">
        Seus blocos de estudo da semana. Tópicos que você domina menos e
        revisões vencidas ganham prioridade; clique num bloco para registrar a
        nota ou trocar o que estudar.
      </p>

      <div className="estudo-barra">
        <div className="estudo-semana-nav">
          <button
            type="button"
            className="estudo-botao"
            aria-label="Semana anterior"
            onClick={() => setSegunda((atual) => somarDias(atual, -7))}
          >
            ‹
          </button>
          <span>
            {formatarDia(segunda)} a {formatarDia(domingo)}
          </span>
          <button
            type="button"
            className="estudo-botao"
            aria-label="Próxima semana"
            onClick={() => setSegunda((atual) => somarDias(atual, 7))}
          >
            ›
          </button>
          {segunda !== segundaDe(hoje) && (
            <button
              type="button"
              className="estudo-botao"
              onClick={() => setSegunda(segundaDe(hoje))}
            >
              Esta semana
            </button>
          )}
        </div>
        <button
          type="button"
          className="estudo-botao principal"
          onClick={(evento) =>
            setEditandoHorarios(evento.currentTarget.getBoundingClientRect())
          }
        >
          Meus horários
        </button>
      </div>

      {!estado.materias.length ? (
        <p className="estudo-aviso">
          Cadastre suas matérias e os tópicos do edital para o rodízio montar o
          cronograma. <Link to="/estudo/materias">Ir para Matérias</Link>
        </p>
      ) : (
        semHorarios && (
          <p className="estudo-aviso">
            Defina em <strong>Meus horários</strong> quando você estuda durante
            a semana.
          </p>
        )
      )}

      <div className="estudo-semana">
        {dias.map((dia) => {
          const doDia = blocos.filter((bloco) => bloco.dia === dia)
          const balanco = balancoDoEstudo(blocos, dia, hoje)

          return (
            <section
              key={dia}
              className={`estudo-dia${dia === hoje ? ' dia-de-hoje' : ''}${dia < hoje ? ' ja-passou' : ''}`}
              aria-label={formatarDia(dia)}
            >
              <h2>
                {formatarDia(dia)}
                {balanco && (
                  <span
                    className={`agenda-dia-balanco ${balanco}`}
                    role="img"
                    aria-label={TEXTO_DO_BALANCO[balanco]}
                    title={TEXTO_DO_BALANCO[balanco]}
                  >
                    <RostoDoBalanco tipo={balanco} />
                  </span>
                )}
              </h2>
              {doDia.length ? (
                doDia.map((bloco) => (
                  <CartaoDoBloco
                    key={bloco.chave + (bloco.topico?.id ?? '')}
                    bloco={bloco}
                    aoAbrir={(item, origem) =>
                      setAberto({ bloco: item, origem })
                    }
                  />
                ))
              ) : (
                <p className="estudo-dia-vazio">Sem blocos</p>
              )}
            </section>
          )
        })}
      </div>

      {aberto && (
        <JanelaDoBloco
          bloco={aberto.bloco}
          origem={aberto.origem}
          estado={estado}
          hoje={hoje}
          aoFechar={() => setAberto(null)}
        />
      )}

      {editandoHorarios && (
        <JanelaNaPagina
          origem={editandoHorarios}
          largura={460}
          rotulo="Meus horários"
          className="estudo-janela"
          aoFechar={() => setEditandoHorarios(null)}
        >
          {(fechar) => (
            <HorariosDaSemana
              horarios={estado.horarios}
              aoCancelar={() => fechar()}
              aoSalvar={(horarios) =>
                fechar(() => alterarEstudo((atual) => ({ ...atual, horarios })))
              }
            />
          )}
        </JanelaNaPagina>
      )}
    </div>
  )
}

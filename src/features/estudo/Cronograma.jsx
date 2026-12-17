import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import RostoDoBalanco from '../../shared/components/RostoDoBalanco'
import {
  NIVEIS,
  balancoDoEstudo,
  blocosPorMateria,
  chaveDoDia,
  montarCronograma,
  idDoBloco,
  segundaDe,
  somarDias,
} from './estudo'
import { alterarEstudo, useEstudo } from './estudoStore'
import HorariosLivres from './HorariosLivres'
import { CartaoDoBloco, JanelaDoBloco, MarcaDaMateria } from './JanelaDoBloco'
import { formatarDia } from './textos'
import './Estudo.css'

const TEXTO_DO_BALANCO = {
  tudo: 'Todos os blocos do dia registrados',
  faltou: 'Ficou bloco sem registrar',
  bravo: 'Menos da metade dos blocos registrados',
}

/**
 * Como o rodízio preenche os horários, em linguagem simples (dá para
 * esconder), e quantos blocos cada matéria recebeu na semana mostrada.
 */
function ComoFoiMontado({ porMateria }) {
  return (
    <details className="estudo-como">
      <summary>
        <span>Como o cronograma é montado</span>
        {porMateria.length > 0 && (
          <span className="estudo-como-resumo">
            {porMateria
              .map((item) => `${item.materia.nome} ${item.blocos}`)
              .join(' · ')}
          </span>
        )}
      </summary>
      <div className="estudo-como-corpo">
        <p>Cada horário livre recebe um tópico, nesta ordem de prioridade:</p>
        <ol>
          <li>
            <strong>Revisões vencidas</strong>, das mais atrasadas para as
            menos, e as de nível mais baixo primeiro.
          </li>
          <li>
            <strong>Primeiro estudo</strong> dos tópicos ainda não vistos: das
            matérias mais importantes para as menos, na ordem do edital.
          </li>
          <li>
            <strong>Reforço</strong> dos tópicos que ainda estão em nível baixo
            (abaixo de Avançado), mesmo sem revisão vencida.
          </li>
        </ol>
        <p>
          No mesmo dia, as matérias se alternam e nenhum tópico se repete. Um
          tópico só volta quando a revisão dele vence, conforme o nível que você
          marcou:{' '}
          {NIVEIS.map(
            (opcao) =>
              `${opcao.nome} em ${opcao.dias} ${opcao.dias === 1 ? 'dia' : 'dias'}`,
          ).join(', ')}
          . O que você muda à mão num bloco vale por cima do automático.
        </p>
        {porMateria.length > 0 && (
          <>
            <p className="estudo-rotulo">Blocos de cada matéria nesta semana</p>
            <ul className="estudo-como-materias">
              {porMateria.map((item) => (
                <li key={item.materia.id}>
                  <MarcaDaMateria materia={item.materia} />
                  {item.materia.nome}
                  <strong>{item.blocos}</strong>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </details>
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

  // A janela aberta acompanha o bloco (fila e notas mudam com ela aberta)
  const blocoAberto = aberto
    ? blocos.find((bloco) => idDoBloco(bloco) === aberto.id)
    : null

  return (
    <div className="estudo-pagina">
      <h1 className="titulo-pagina">Cronograma</h1>
      <p className="subtitulo-pagina">
        Seus horários de estudo da semana, preenchidos com o conteúdo. Clique
        num bloco para ver por que aquele tópico está ali, marcar como ficou o
        seu domínio ou mudar o que estudar.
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
            Conte em <strong>Meus horários</strong> quando você está livre
            durante a semana: o app divide esse tempo em blocos de estudo.
          </p>
        )
      )}

      <ComoFoiMontado porMateria={blocosPorMateria(blocos)} />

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
                    key={idDoBloco(bloco)}
                    bloco={bloco}
                    aoAbrir={(item, origem) =>
                      setAberto({ id: idDoBloco(item), origem })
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

      {blocoAberto && (
        <JanelaDoBloco
          bloco={blocoAberto}
          origem={aberto.origem}
          estado={estado}
          hoje={hoje}
          aoFechar={() => setAberto(null)}
        />
      )}

      {editandoHorarios && (
        <JanelaNaPagina
          origem={editandoHorarios}
          largura={560}
          rotulo="Meus horários"
          className="estudo-janela"
          aoFechar={() => setEditandoHorarios(null)}
        >
          {(fechar) => (
            <HorariosLivres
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

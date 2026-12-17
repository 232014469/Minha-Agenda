import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import RostoDoBalanco from '../../shared/components/RostoDoBalanco'
import {
  NIVEIS,
  balancoDoEstudo,
  diasPorMateria,
  chaveDoDia,
  montarCronograma,
  idDoBloco,
  segundaDe,
  somarDias,
} from './estudo'
import { alterarEstudo, useEstudo } from './estudoStore'
import HorariosLivres from './HorariosLivres'
import { CartaoDoBloco, JanelaDoBloco, MarcaDaMateria } from './JanelaDoBloco'
import { ehFimDeSemana, feriadoDe } from './feriados'
import { formatarDia } from './textos'
import './Estudo.css'

const TEXTO_DO_BALANCO = {
  tudo: 'Estudo registrado em todos os períodos do dia',
  faltou: 'Ficou período sem registro',
  bravo: 'Menos da metade dos períodos com registro',
}

/**
 * Como o rodízio preenche os horários, em linguagem simples (dá para
 * esconder), e em quantos dias cada matéria aparece na semana mostrada.
 */
function ComoFoiMontado({ porMateria }) {
  return (
    <details className="estudo-como">
      <summary>
        <span>Como o cronograma é montado</span>
        {porMateria.length > 0 && (
          <span className="estudo-como-resumo">
            {porMateria
              .map(
                (item) =>
                  `${item.materia.nome} ${item.dias} ${item.dias === 1 ? 'dia' : 'dias'}`,
              )
              .join(' · ')}
          </span>
        )}
      </summary>
      <div className="estudo-como-corpo">
        <p>
          <strong>Cada dia de estudo é de uma matéria só</strong>, em todos os
          seus horários: com pouco tempo, espalhar várias matérias não rende. A
          matéria do dia é a que mais precisa de você, olhando, nesta ordem:
        </p>
        <ol>
          <li>
            <strong>Revisões vencidas</strong> dela (e quão atrasadas estão).
          </li>
          <li>
            <strong>Tópico em estudo</strong> para continuar (começado e não
            terminado).
          </li>
          <li>
            <strong>Há quantos dias</strong> ela não é estudada, para todas
            terem vez.
          </li>
          <li>
            <strong>A importância</strong> dela no edital e os tópicos que ainda
            faltam ver.
          </li>
        </ol>
        <p>
          Dentro da matéria, a sugestão de por onde seguir é: revisões vencidas,
          o que está em estudo, os próximos tópicos do edital e reforço dos de
          nível baixo. Ao terminar um tópico você marca o nível, e ele volta
          para revisão em:{' '}
          {NIVEIS.map(
            (opcao) =>
              `${opcao.nome} ${opcao.dias} ${opcao.dias === 1 ? 'dia' : 'dias'}`,
          ).join(', ')}
          . Se estudou só uma parte, ele fica em estudo e volta primeiro na
          próxima vez da matéria. A matéria que você escolhe à mão para um dia
          vale por cima do automático.
        </p>
        {porMateria.length > 0 && (
          <>
            <p className="estudo-rotulo">Dias de cada matéria nesta semana</p>
            <ul className="estudo-como-materias">
              {porMateria.map((item) => (
                <li key={item.materia.id}>
                  <MarcaDaMateria materia={item.materia} />
                  {item.materia.nome}
                  <strong>{item.dias}</strong>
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
 * Cronograma da semana: os horários de estudo, cada dia com uma matéria
 * escolhida pelo rodízio e as sugestões de por onde seguir nela. Fins de
 * semana e feriados ficam sinalizados (dá para estudar neles normalmente).
 * Clicar num período registra o que foi estudado ou muda a matéria do dia.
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

  // A janela aberta acompanha o período (os registros mudam com ela aberta)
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

      <ComoFoiMontado porMateria={diasPorMateria(blocos)} />

      <div className="estudo-semana">
        {dias.map((dia) => {
          const doDia = blocos.filter((bloco) => bloco.dia === dia)
          const balanco = balancoDoEstudo(blocos, dia, hoje)
          const feriado = feriadoDe(dia)
          const fimDeSemana = ehFimDeSemana(dia)

          return (
            <section
              key={dia}
              className={`estudo-dia${dia === hoje ? ' dia-de-hoje' : ''}${dia < hoje ? ' ja-passou' : ''}${
                feriado ? ' feriado' : fimDeSemana ? ' fim-de-semana' : ''
              }`}
              aria-label={`${formatarDia(dia)}${feriado ? `, ${feriado.nome}` : ''}`}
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
              {(feriado || fimDeSemana) && (
                <p className="estudo-dia-sinal">
                  {feriado
                    ? `${feriado.nome}${feriado.facultativo ? ' (ponto facultativo)' : ' (feriado)'}`
                    : 'Fim de semana'}
                </p>
              )}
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
                <p className="estudo-dia-vazio">Sem horário de estudo</p>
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

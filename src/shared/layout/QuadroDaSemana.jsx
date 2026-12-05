import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useDados } from '../../dados/useDados'
import { EVENTO_ALERTA_POSTIT } from '../gatinhos/gatos'
import '../cores.css'
import { atividadesDaSemana, rotuloDoDia } from './semana'
import SeloAvaliativa from '../components/SeloAvaliativa'
import { ehAtrasada } from '../../features/agenda/agendaUtils'

const AVISOS = {
  atrasada: 'Atrasada',
  hoje: 'Vence hoje',
  amanha: 'Vence amanhã',
}

/**
 * Quadro fixo no menu lateral com as atividades pendentes da semana, em
 * post-its. Clicar num post-it abre a página Post it com ele em destaque. Fica sempre à mostra. O post-it
 * de cada atividade atrasada ou de hoje avisada pelo alerta "Pode não!" pisca
 * por alguns segundos.
 */
export default function QuadroDaSemana({ hoje = new Date() }) {
  const { materias, tarefas } = useDados()
  // Ids das atividades atrasadas ou de hoje avisadas pelo alerta
  const [alertados, setAlertados] = useState([])

  useEffect(() => {
    let fim

    function alertar(evento) {
      clearTimeout(fim)
      setAlertados([evento.detail].flat())
      fim = setTimeout(() => setAlertados([]), 6000)
    }

    window.addEventListener(EVENTO_ALERTA_POSTIT, alertar)

    return () => {
      window.removeEventListener(EVENTO_ALERTA_POSTIT, alertar)
      clearTimeout(fim)
    }
  }, [])
  const daSemana = atividadesDaSemana(tarefas, hoje)
  const corDe = (id) =>
    materias.find((materia) => materia.id === id)?.cor ?? 'amarelo'
  const nomeDe = (id) =>
    materias.find((materia) => materia.id === id)?.nome ?? ''

  return (
    <section className="semana" aria-labelledby="semana-titulo">
      <h2 id="semana-titulo">Esta semana</h2>
      {daSemana.length === 0 ? (
        <p className="semana-vazia">Nada pendente nesta semana.</p>
      ) : (
        <ul className="semana-lista">
          {daSemana.map((tarefa) => {
            const dia = rotuloDoDia(tarefa.prazo, hoje)
            // Mesmo aviso dos post-its da página Post it: amanhã, hoje e
            // atrasada ganham o selo "!" pulsando, cada um na sua cor.
            const urgencia = ehAtrasada(tarefa, hoje)
              ? 'atrasada'
              : dia === 'Hoje'
                ? 'hoje'
                : dia === 'Amanhã'
                  ? 'amanha'
                  : null

            return (
              <li
                key={tarefa.id}
                className={`semana-postit materia-cor-${corDe(tarefa.materiaId)}${
                  urgencia ? ` semana-${urgencia}` : ''
                }${alertados.includes(tarefa.id) ? ' semana-alerta' : ''}`}
                data-tarefa-id={tarefa.id}
                title={`${tarefa.titulo} · ${nomeDe(tarefa.materiaId)}${
                  urgencia ? ` · ${AVISOS[urgencia]}` : ''
                }`}
              >
                <Link
                  className="semana-abrir"
                  to="/post-it"
                  state={{ destacar: tarefa.id }}
                  aria-label={`Ver ${tarefa.titulo} no Post it`}
                />
                {urgencia && (
                  <span className="semana-selo" aria-hidden="true">
                    !
                  </span>
                )}
                <span className="semana-titulo">
                  <SeloAvaliativa tarefa={tarefa} />
                  {tarefa.titulo}
                </span>
                <span className="semana-materia">
                  {nomeDe(tarefa.materiaId)}
                </span>
                <span className="semana-dia">
                  {urgencia === 'atrasada' ? 'Atrasada' : dia}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

import { Link } from 'react-router'
import '../../shared/cores.css'
import { DIAS, diaDoSigaa, horariosDa } from './horarios'
import './GradeDaSemana.css'

const minutos = (hora) => {
  const [h, m] = hora.split(':').map(Number)

  return h * 60 + m
}
const paraHora = (total) =>
  `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`

/**
 * Grade da semana: uma coluna por dia (segunda a sexta, e sábado se houver
 * aula) e cada aula no seu horário, na cor da matéria, com a sala. O dia de
 * hoje fica marcado, com uma linha na hora de agora. Sem horários, mostra
 * como importar do SIGAA.
 */
export default function GradeDaSemana({ materias, agora = new Date() }) {
  const aulas = materias.flatMap((materia) =>
    horariosDa(materia).map((aula) => ({ ...aula, materia })),
  )

  if (!aulas.length) {
    return (
      <div className="grade-vazia">
        <p>Nenhuma matéria deste semestre tem horário de aula ainda.</p>
        <Link to="/adicionar-materia">Importar a grade do SIGAA →</Link>
      </div>
    )
  }

  const dias = aulas.some((aula) => aula.dia === 7)
    ? [2, 3, 4, 5, 6, 7]
    : [2, 3, 4, 5, 6]
  // Da hora cheia antes da primeira aula até a hora cheia depois da última
  const inicio =
    Math.floor(Math.min(...aulas.map((aula) => minutos(aula.inicio))) / 60) * 60
  const fim =
    Math.ceil(Math.max(...aulas.map((aula) => minutos(aula.fim))) / 60) * 60
  const total = fim - inicio
  const horas = Array.from(
    { length: total / 60 + 1 },
    (_, indice) => inicio + indice * 60,
  )
  const hoje = diaDoSigaa(agora.getDay())
  const agoraMin = agora.getHours() * 60 + agora.getMinutes()
  const posicao = (valor) => `${((valor - inicio) / total) * 100}%`

  return (
    <div
      className="grade-semana"
      style={{ '--colunas': dias.length, '--horas': total / 60 }}
      role="table"
      aria-label="Aulas da semana"
    >
      <div className="grade-cabeca" role="row">
        <span role="columnheader" className="grade-canto" />
        {dias.map((dia) => (
          <span
            key={dia}
            role="columnheader"
            className={dia === hoje ? 'grade-hoje' : ''}
          >
            {DIAS[dia - 1]}
          </span>
        ))}
      </div>
      <div className="grade-corpo" role="row">
        <div className="grade-horas" aria-hidden="true">
          {horas.map((hora) => (
            <span key={hora} style={{ top: posicao(hora) }}>
              {paraHora(hora)}
            </span>
          ))}
        </div>
        {dias.map((dia) => (
          <div
            key={dia}
            role="cell"
            className={`grade-dia${dia === hoje ? ' grade-hoje' : ''}`}
            aria-label={DIAS[dia - 1]}
          >
            {horas.slice(1, -1).map((hora) => (
              <span
                key={hora}
                className="grade-linha"
                style={{ top: posicao(hora) }}
              />
            ))}
            {aulas
              .filter((aula) => aula.dia === dia)
              .map((aula) => (
                <Link
                  key={`${aula.materia.id}-${aula.inicio}`}
                  to={`/materias/${aula.materia.id}`}
                  className={`grade-aula materia-cor-${aula.materia.cor}${
                    dia === hoje &&
                    agoraMin >= minutos(aula.inicio) &&
                    agoraMin < minutos(aula.fim)
                      ? ' agora'
                      : ''
                  }`}
                  style={{
                    top: posicao(minutos(aula.inicio)),
                    height: `calc(${((minutos(aula.fim) - minutos(aula.inicio)) / total) * 100}% - 3px)`,
                  }}
                  title={`${aula.materia.nome}, ${aula.inicio}–${aula.fim}${
                    aula.materia.local ? `, ${aula.materia.local}` : ''
                  }`}
                >
                  <strong>{aula.materia.nome}</strong>
                  <span>
                    {aula.inicio}–{aula.fim}
                  </span>
                  {aula.materia.local && <span>{aula.materia.local}</span>}
                </Link>
              ))}
            {dia === hoje && agoraMin > inicio && agoraMin < fim && (
              <span
                className="grade-agora"
                style={{ top: posicao(agoraMin) }}
                aria-hidden="true"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

import { iniciaisDe, nomesDeQuemFaz } from './pinturaDeQuemFaz'
import './quemFaz.css'

/** Ao lado do nome da tarefa: bolinhas de quem faz (ou 👥 / tracejado). */
export function QuemFaz({ quem }) {
  return (
    <span className="quem-faz" title={nomesDeQuemFaz(quem)} aria-hidden="true">
      {quem.tipo === 'grupo' ? (
        <span className="quem-faz-grupo">👥</span>
      ) : quem.tipo === 'ninguem' ? (
        <span className="quem-faz-ninguem" />
      ) : (
        quem.membros
          .slice(0, 4)
          .map((membro) => (
            <span
              key={membro.id}
              className={`quem-faz-bolinha materia-cor-${membro.cor}`}
            />
          ))
      )}
    </span>
  )
}

/**
 * No fim da barra: as iniciais de quem faz, cada uma na cor da pessoa (até
 * `maximo` e "+N"); o grupo todo, 👥.
 */
export function IniciaisDeQuemFaz({ quem, maximo = 2, className = '', style }) {
  if (quem.tipo === 'ninguem') return null

  return (
    <span
      className={`quem-iniciais ${className}`}
      style={style}
      title={nomesDeQuemFaz(quem)}
      aria-hidden="true"
    >
      {quem.tipo === 'grupo' ? (
        <span className="quem-inicial quem-inicial-grupo">👥</span>
      ) : (
        <>
          {quem.membros.slice(0, maximo).map((membro) => (
            <span
              key={membro.id}
              className={`quem-inicial materia-cor-${membro.cor}`}
            >
              {iniciaisDe(membro.nome)}
            </span>
          ))}
          {quem.membros.length > maximo && (
            <span className="quem-inicial quem-inicial-mais">
              +{quem.membros.length - maximo}
            </span>
          )}
        </>
      )}
    </span>
  )
}

/** Legenda das barras. */
export function LegendaDeQuemFaz() {
  return (
    <p className="quem-faz-legenda comu-nota">
      <span>
        <span className="quem-iniciais">
          <span className="quem-inicial materia-cor-lilas">AB</span>
        </span>
        quem faz (na cor da pessoa)
      </span>
      <span>
        <span className="quem-iniciais">
          <span className="quem-inicial quem-inicial-grupo">👥</span>
        </span>
        o grupo todo
      </span>
      <span>
        <span className="quem-faz-amostra pintura-neutra pintura-fazendo" />{' '}
        listrada: em andamento
      </span>
      <span>
        <span className="quem-faz-amostra pintura-ninguem" /> tracejada: sem
        responsável
      </span>
    </p>
  )
}

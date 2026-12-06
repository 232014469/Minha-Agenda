import { nomesDeQuemFaz, pinturaDaBarra } from './pinturaDeQuemFaz'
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

/** Legenda das cores das barras. */
export function LegendaDeQuemFaz({ membros }) {
  const exemplo = membros.filter((membro) => !membro.saiu).slice(0, 2)
  const varios =
    exemplo.length === 2
      ? pinturaDaBarra({ tipo: 'varios', membros: exemplo })
      : null

  return (
    <p className="quem-faz-legenda comu-nota">
      <span>
        <span className="quem-faz-amostra materia-cor-lilas" /> uma pessoa: a
        cor dela
      </span>
      {varios && (
        <span>
          <span
            className={`quem-faz-amostra ${varios.className}`}
            style={varios.style}
          />{' '}
          mais de uma: faixas com as cores
        </span>
      )}
      <span>
        <span className="quem-faz-amostra pintura-grupo" /> o grupo todo
      </span>
      <span>
        <span className="quem-faz-amostra pintura-ninguem" /> sem responsável
      </span>
      <span>
        <span className="quem-faz-amostra materia-cor-cinza pintura-fazendo" />{' '}
        listrada: em andamento
      </span>
    </p>
  )
}

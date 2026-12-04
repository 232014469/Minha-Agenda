import { Link } from 'react-router'
import { nomeDoSemestre } from '../../dados/armazenamento'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import SeloAvaliativa from '../../shared/components/SeloAvaliativa'
import '../../shared/cores.css'
import { textoDosDias } from './inicioUtils'
import { panoramaDeProvas } from './provas'
import './PainelDeProvas.css'

const ICONES = {
  'mesmo-dia': '📚',
  'dia-cheio': '🗓️',
  vespera: '⏰',
  semana: '🔥',
}

const hora = (prazo) =>
  new Date(prazo).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })

/**
 * Painel de provas, aberto pelo cartão amarelo "Próxima prova": quantas
 * provas vêm aí, os avisos (duas provas no mesmo dia, dia cheio de entregas,
 * entrega na véspera de prova, semana com muitas provas) e cada dia com
 * prova, com o que mais vence nele. Sai do cartão e volta para ele.
 */
export default function PainelDeProvas({
  tarefas,
  materias,
  semestre,
  origem,
  aoFechar,
  agora = new Date(),
}) {
  const { dias, alertas, numeros } = panoramaDeProvas(tarefas, materias, agora)

  return (
    <JanelaNaPagina
      origem={origem}
      largura={560}
      rotulo="Provas"
      className="painel-provas"
      aoFechar={aoFechar}
    >
      {(fechar) => (
        <>
          <header className="painel-provas-topo">
            <div>
              <h2>Provas</h2>
              <p>Semestre {nomeDoSemestre(semestre)}</p>
            </div>
            <button
              type="button"
              className="painel-provas-fechar"
              aria-label="Fechar"
              onClick={() => fechar()}
              autoFocus
            >
              ×
            </button>
          </header>

          <dl className="painel-provas-numeros">
            <div>
              <dt>Próximos 7 dias</dt>
              <dd>{numeros.semana}</dd>
            </div>
            <div>
              <dt>Próximos 30 dias</dt>
              <dd>{numeros.mes}</dd>
            </div>
            <div>
              <dt>Até o fim</dt>
              <dd>{numeros.total}</dd>
            </div>
          </dl>

          <section aria-labelledby="painel-provas-atencao">
            <h3 id="painel-provas-atencao">Atenção</h3>
            {alertas.length ? (
              <ul className="painel-provas-alertas">
                {alertas.map((alerta) => (
                  <li
                    key={`${alerta.tipo}-${alerta.data.getTime()}`}
                    className={`painel-provas-alerta painel-provas-${alerta.tipo}`}
                  >
                    <span aria-hidden="true">{ICONES[alerta.tipo]}</span>
                    <span>
                      <strong>{alerta.titulo}</strong>
                      <small>{alerta.detalhe}</small>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="painel-provas-tranquilo">
                Nada embolado: nenhum dia com duas provas nem cheio de entregas.
                🎉
              </p>
            )}
          </section>

          <section aria-labelledby="painel-provas-proximas">
            <h3 id="painel-provas-proximas">Próximas provas</h3>
            <ol className="painel-provas-dias">
              {dias.map((dia) => (
                <li key={dia.chave} className="painel-provas-dia">
                  <div className="painel-provas-data">
                    <strong>{dia.nome}</strong>
                    <span className={dia.dias <= 2 ? 'perto' : ''}>
                      {textoDosDias(dia.dias)}
                    </span>
                  </div>
                  <ul>
                    {dia.provas.map((prova) => (
                      <li key={prova.id}>
                        <Link
                          to={`/materias/${prova.materiaId}`}
                          className={`painel-provas-prova materia-cor-${prova.materiaCor}`}
                        >
                          <strong>
                            <SeloAvaliativa tarefa={prova} />
                            {prova.titulo}
                          </strong>
                          <span>
                            {prova.materiaNome} · {hora(prova.prazo)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {dia.outras.length > 0 && (
                    <p className="painel-provas-junto">
                      Também neste dia:{' '}
                      {dia.outras
                        .map(
                          (tarefa) =>
                            `${tarefa.titulo} (${tarefa.materiaNome})`,
                        )
                        .join(', ')}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </JanelaNaPagina>
  )
}

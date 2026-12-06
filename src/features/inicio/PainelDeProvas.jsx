import { Link } from 'react-router'
import { nomeDoSemestre } from '../../dados/armazenamento'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import SeloAvaliativa from '../../shared/components/SeloAvaliativa'
import '../../shared/cores.css'
import { textoDosDias } from './inicioUtils'
import { nomeDoDia, panoramaDeProvas } from './provas'
import { useRevisoes } from '../revisao/useRevisoes'
import { formatarMinutos } from '../revisao/revisao'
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
  const revisoes = useRevisoes()
  // Os próximos 7 dias do plano de revisão
  const limite = new Date(
    agora.getFullYear(),
    agora.getMonth(),
    agora.getDate() + 7,
  )
  const diasDeRevisao = [...revisoes.porDia.values()].filter(
    (lista) => lista[0].dia < limite,
  )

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

          <section aria-labelledby="painel-provas-revisao">
            <h3 id="painel-provas-revisao">Plano de revisão</h3>
            {!revisoes.ativo ? (
              <p className="painel-provas-tranquilo">
                Desligado. Dá para ligar em Configurações → Estudo e lembretes.
              </p>
            ) : (
              <>
                {revisoes.apertos.length > 0 && (
                  <ul className="painel-provas-alertas">
                    {revisoes.apertos.map((aperto) => (
                      <li
                        key={aperto.prova.id}
                        className="painel-provas-alerta painel-provas-aperto"
                      >
                        <span aria-hidden="true">⏳</span>
                        <span>
                          <strong>
                            Pouco tempo para {aperto.prova.titulo}
                          </strong>
                          <small>
                            {formatarMinutos(aperto.minutos)} de revisão,
                            dividindo os dias com{' '}
                            {aperto.com.map((prova) => prova.titulo).join(', ')}
                            . Dá para começar antes ou estudar mais por dia.
                          </small>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {diasDeRevisao.length ? (
                  <ol className="painel-revisao-dias">
                    {diasDeRevisao.map((lista) => (
                      <li key={lista[0].chave}>
                        <strong>{nomeDoDia(lista[0].dia)}</strong>
                        <ul>
                          {lista.map((sessao) => (
                            <li
                              key={sessao.id}
                              className={`painel-revisao materia-cor-${
                                sessao.materia?.cor ?? 'lilas'
                              }${revisoes.feita(sessao) ? ' feita' : ''}`}
                            >
                              <label>
                                <input
                                  type="checkbox"
                                  checked={revisoes.feita(sessao)}
                                  onChange={() => revisoes.alternar(sessao.id)}
                                />
                                <span>
                                  📖 {sessao.prova.titulo}
                                  <small>
                                    {sessao.materia?.nome} ·{' '}
                                    {formatarMinutos(sessao.minutos)}
                                  </small>
                                </span>
                              </label>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="painel-provas-tranquilo">
                    Nenhuma revisão nos próximos 7 dias.
                  </p>
                )}
              </>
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

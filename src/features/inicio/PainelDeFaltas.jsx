import { Link } from 'react-router'
import { nomeDoSemestre } from '../../dados/armazenamento'
import { useDados } from '../../dados/useDados'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import SeloAvaliativa from '../../shared/components/SeloAvaliativa'
import '../../shared/cores.css'
import BarraDeFaltas from '../faltas/BarraDeFaltas'
import { HORAS_POR_ENCONTRO } from '../faltas/faltas'
import { descreverHorarios, horariosDa } from '../grade/horarios'
import { MEDIA_PARA_PASSAR, formatarNota } from '../notas/notas'
import { faltasENotas } from './faltasENotas'
import { diasAte, textoDosDias } from './inicioUtils'
import './PainelDeFaltas.css'

const FRASES = {
  precisa: (notas) => `precisa de ${formatarNota(notas.precisa)} no que falta`,
  aprovado: () => 'já passou',
  impossivel: () => `não chega mais a ${formatarNota(MEDIA_PARA_PASSAR)}`,
  reprovado: () => 'reprovado por falta',
  fechada: (notas) =>
    notas.media >= MEDIA_PARA_PASSAR ? 'aprovado' : 'notas fechadas',
  'sem-notas': () => 'nenhuma nota ainda',
}

/**
 * Painel de faltas e notas, aberto pelo cartão do Dashboard: os números do
 * semestre, os avisos (limite de faltas, média que não chega) e cada matéria
 * por inteiro, com +1 e −1 falta, a menção, o que falta para passar, a
 * próxima avaliação e as aulas. Sai do cartão e volta para ele.
 */
export default function PainelDeFaltas({
  origem,
  aoFechar,
  agora = new Date(),
}) {
  const { materias, tarefas, semestre, registrarFalta } = useDados()
  const { linhas, avisos, numeros } = faltasENotas(materias, tarefas, agora)

  return (
    <JanelaNaPagina
      origem={origem}
      largura={720}
      rotulo="Faltas e notas"
      className="painel-faltas"
      aoFechar={aoFechar}
    >
      {(fechar) => (
        <>
          <header className="painel-faltas-topo">
            <div>
              <h2>Faltas e notas</h2>
              <p>Semestre {nomeDoSemestre(semestre)}</p>
            </div>
            <button
              type="button"
              className="painel-faltas-fechar"
              aria-label="Fechar"
              onClick={() => fechar()}
              autoFocus
            >
              ×
            </button>
          </header>

          <dl className="painel-faltas-numeros">
            <div>
              <dt>Faltas no semestre</dt>
              <dd>
                {numeros.horas}
                <small> h</small>
              </dd>
            </div>
            <div>
              <dt>Ainda dá para faltar</dt>
              <dd>
                {numeros.restam}
                <small>
                  {' '}
                  {numeros.restam === 1 ? 'encontro' : 'encontros'}
                </small>
              </dd>
            </div>
            <div className={numeros.emRisco ? 'alerta' : ''}>
              <dt>Matérias em risco</dt>
              <dd>{numeros.emRisco}</dd>
            </div>
          </dl>

          {avisos.length > 0 && (
            <ul className="painel-faltas-avisos" aria-label="Avisos">
              {avisos.map((aviso) => (
                <li
                  key={`${aviso.tipo}-${aviso.materia.id}`}
                  className={`gravidade-${aviso.gravidade}`}
                >
                  <span aria-hidden="true">
                    {aviso.tipo === 'faltas' ? '🚪' : '📝'}
                  </span>
                  {aviso.texto}
                </li>
              ))}
            </ul>
          )}

          <ul className="painel-faltas-materias">
            {linhas.map(({ materia, notas, proximaAvaliacao, risco }) => {
              const aulas = horariosDa(materia)

              return (
                <li
                  key={materia.id}
                  className={`painel-faltas-materia materia-cor-${materia.cor}${risco ? ' risco' : ''}`}
                >
                  <div className="painel-faltas-cabeca">
                    <Link to={`/materias/${materia.id}`}>{materia.nome}</Link>
                    {notas.mencao && (
                      <span
                        className={`inicio-materia-mencao notas-mencao-${notas.mencao.sigla.toLowerCase()}`}
                        title={notas.mencao.nome}
                      >
                        {notas.mencao.sigla} · {formatarNota(notas.media)}
                      </span>
                    )}
                  </div>

                  <div className="painel-faltas-linha">
                    <BarraDeFaltas materia={materia} comNome={false} />
                    <div className="painel-faltas-botoes">
                      <button
                        type="button"
                        aria-label={`−1 falta em ${materia.nome}`}
                        title={`Tirar uma falta (${HORAS_POR_ENCONTRO} h)`}
                        disabled={!materia.faltas}
                        onClick={() =>
                          registrarFalta(materia.id, -HORAS_POR_ENCONTRO)
                        }
                      >
                        −1
                      </button>
                      <button
                        type="button"
                        aria-label={`+1 falta em ${materia.nome}`}
                        title={`+1 falta (${HORAS_POR_ENCONTRO} h)`}
                        onClick={() =>
                          registrarFalta(materia.id, HORAS_POR_ENCONTRO)
                        }
                      >
                        +1
                      </button>
                    </div>
                  </div>

                  <dl className="painel-faltas-detalhes">
                    <div>
                      <dt>Notas</dt>
                      <dd>{FRASES[notas.situacao]?.(notas)}</dd>
                    </div>
                    <div>
                      <dt>Próxima avaliação</dt>
                      <dd>
                        {proximaAvaliacao ? (
                          <>
                            <SeloAvaliativa tarefa={proximaAvaliacao} />
                            {proximaAvaliacao.titulo},{' '}
                            {textoDosDias(
                              diasAte(proximaAvaliacao.prazo, agora),
                            )}
                          </>
                        ) : (
                          'nenhuma marcada'
                        )}
                      </dd>
                    </div>
                    {aulas.length > 0 && (
                      <div>
                        <dt>Aulas</dt>
                        <dd>
                          {descreverHorarios(aulas)}
                          {materia.local && ` · ${materia.local}`}
                        </dd>
                      </div>
                    )}
                  </dl>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </JanelaNaPagina>
  )
}

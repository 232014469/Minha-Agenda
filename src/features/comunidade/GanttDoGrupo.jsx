import { useState } from 'react'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import {
  diaDe,
  montarGantt,
  proximaSprint,
  somarDias,
  textoDoDia,
} from './gantt'
import { apagarItem, guardarItem, novoId, vivos } from './grupo'
import './GanttDoGrupo.css'

const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

const nomeDoMes = (data) => {
  const mes = data.toLocaleDateString('pt-BR', { month: 'long' })

  return `${mes[0].toUpperCase()}${mes.slice(1)} ${data.getFullYear()}`
}

const curta = (texto) =>
  diaDe(texto)?.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  }) ?? ''

/**
 * Gantt do grupo: cada sprint (do tamanho que o grupo quiser) é uma linha
 * de resumo, com quanto já foi feito, e embaixo dela as tarefas do quadro
 * com prazo; do grupo todo ou de um integrante.
 */
export default function GanttDoGrupo({ grupo, membros, membroDe, mudar }) {
  const [filtro, setFiltro] = useState(null)
  const [fechados, setFechados] = useState(() => new Set())
  const [janela, setJanela] = useState(null)
  const sprints = vivos(grupo.sprints)
  const gantt = montarGantt({
    sprints,
    cartoes: vivos(grupo.cartoes),
    membro: filtro,
  })
  const coluna = (indice) => indice + 2
  const abrir = (tipo, item) => (evento) =>
    setJanela({
      tipo,
      item,
      origem: evento.currentTarget.getBoundingClientRect(),
    })
  const alternar = (id) =>
    setFechados((atuais) => {
      const novos = new Set(atuais)

      if (novos.has(id)) novos.delete(id)
      else novos.add(id)

      return novos
    })
  const dias = Array.from({ length: gantt.dias }, (_, indice) =>
    somarDias(gantt.inicio, indice),
  )

  // As linhas, na ordem: sprint e, se aberta, as tarefas dela
  const linhas = gantt.grupos.flatMap((bloco) => {
    const id = bloco.sprint?.id ?? 'sem-sprint'

    return [
      { tipo: 'sprint', id, bloco },
      ...(fechados.has(id)
        ? []
        : bloco.tarefas.map((tarefa) => ({
            tipo: 'tarefa',
            id: tarefa.cartao.id,
            tarefa,
          }))),
    ]
  })
  const fimDasLinhas = 3 + Math.max(linhas.length, 1)

  return (
    <div className="gantt-area">
      <div className="gantt-barra-de-cima">
        <div className="gantt-filtro" role="group" aria-label="Mostrar">
          <button
            type="button"
            aria-pressed={filtro === null}
            onClick={() => setFiltro(null)}
          >
            Grupo todo
          </button>
          {membros.map((membro) => (
            <button
              key={membro.id}
              type="button"
              className={`materia-cor-${membro.cor}`}
              aria-pressed={filtro === membro.id}
              onClick={() => setFiltro(membro.id)}
            >
              <span className="gantt-bolinha" aria-hidden="true" />
              {membro.nome}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="comu-botao"
          onClick={abrir('sprint', { id: null, ...proximaSprint(sprints) })}
        >
          ＋ Sprint
        </button>
      </div>

      <div className="gantt-rolagem">
        <div className="gantt" style={{ '--dias': gantt.dias }}>
          {/* Fundo: fins de semana, divisa dos meses e hoje */}
          {dias.map((data, indice) =>
            [0, 6].includes(data.getDay()) ? (
              <div
                key={`fds-${indice}`}
                className="gantt-fds"
                style={{
                  gridRow: `2 / ${fimDasLinhas}`,
                  gridColumn: coluna(indice),
                }}
                aria-hidden="true"
              />
            ) : null,
          )}
          {gantt.meses.slice(1).map((mes) => (
            <div
              key={`divisa-${mes.ano}-${mes.mes}`}
              className="gantt-divisa"
              style={{
                gridRow: `1 / ${fimDasLinhas}`,
                gridColumn: coluna(mes.de),
              }}
              aria-hidden="true"
            />
          ))}
          <div
            className="gantt-hoje"
            style={{
              gridRow: `3 / ${fimDasLinhas}`,
              gridColumn: coluna(gantt.hoje),
            }}
            aria-hidden="true"
          />

          {/* Cabeçalho: meses e dias */}
          <div className="gantt-canto" style={{ gridRow: '1 / 3' }}>
            Sprints e tarefas
          </div>
          {gantt.meses.map((mes) => (
            <div
              key={`mes-${mes.ano}-${mes.mes}`}
              className="gantt-mes"
              style={{
                gridRow: 1,
                gridColumn: `${coluna(mes.de)} / ${coluna(mes.ate) + 1}`,
              }}
            >
              <span>
                {mes.ate - mes.de < 5
                  ? new Date(mes.ano, mes.mes, 1)
                      .toLocaleDateString('pt-BR', { month: 'short' })
                      .replace('.', '')
                  : nomeDoMes(new Date(mes.ano, mes.mes, 1))}
              </span>
            </div>
          ))}
          {dias.map((data, indice) => (
            <div
              key={`dia-${indice}`}
              className={`gantt-dia${indice === gantt.hoje ? ' hoje' : ''}`}
              style={{ gridRow: 2, gridColumn: coluna(indice) }}
            >
              <span className="gantt-dia-numero">{data.getDate()}</span>
              <small>{LETRAS[data.getDay()]}</small>
            </div>
          ))}

          {linhas.map((linha, indice) => {
            const gridRow = indice + 3

            if (linha.tipo === 'sprint') {
              const { bloco } = linha
              const aberto = !fechados.has(linha.id)
              const porcento = bloco.total
                ? Math.round((bloco.feitas / bloco.total) * 100)
                : 0
              const nome =
                bloco.sprint?.nome ||
                (bloco.sprint ? 'Sprint' : 'Fora das sprints')

              return [
                <div
                  key={`nome-${linha.id}`}
                  className="gantt-nome gantt-nome-sprint"
                  style={{ gridRow }}
                >
                  <button
                    type="button"
                    className="gantt-seta"
                    aria-expanded={aberto}
                    aria-label={`${aberto ? 'Fechar' : 'Abrir'} ${nome}`}
                    onClick={() => alternar(linha.id)}
                  >
                    {aberto ? '▾' : '▸'}
                  </button>
                  {bloco.sprint ? (
                    <button
                      type="button"
                      className="gantt-nome-texto"
                      title={`${nome}: ${curta(bloco.sprint.inicio)} a ${curta(bloco.sprint.fim)} (clique para mudar)`}
                      onClick={abrir('sprint', bloco.sprint)}
                    >
                      {nome}
                    </button>
                  ) : (
                    <span className="gantt-nome-texto">{nome}</span>
                  )}
                </div>,
                bloco.sprint && (
                  <button
                    key={`resumo-${linha.id}`}
                    type="button"
                    className="gantt-resumo"
                    style={{
                      gridRow,
                      gridColumn: `${coluna(bloco.de)} / ${coluna(bloco.ate) + 1}`,
                      '--feito': `${porcento}%`,
                    }}
                    title={`${nome}: ${curta(bloco.sprint.inicio)} a ${curta(bloco.sprint.fim)} · ${bloco.feitas} de ${bloco.total} feitas`}
                    aria-label={`${nome}, ${porcento}% feito. Mudar a sprint`}
                    onClick={abrir('sprint', bloco.sprint)}
                  >
                    <span>{bloco.total ? `${porcento}%` : ''}</span>
                  </button>
                ),
              ]
            }

            const { tarefa } = linha
            const { cartao } = tarefa
            const dono = membroDe(filtro ?? cartao.responsaveis[0])
            const nomes = cartao.responsaveis
              .map((id) => membroDe(id)?.nome)
              .filter(Boolean)
              .join(', ')
            const descricao = `${cartao.titulo} · ${
              tarefa.marco
                ? `entrega ${curta(cartao.prazo)}`
                : `${curta(textoDoDia(somarDias(gantt.inicio, tarefa.de)))} a ${curta(cartao.prazo)}`
            }${nomes ? ` · ${nomes}` : ''}${cartao.coluna === 'feito' ? ' · feita' : ''}`

            return [
              <button
                key={`nome-${cartao.id}`}
                type="button"
                className="gantt-nome gantt-nome-tarefa"
                style={{ gridRow }}
                title={descricao}
                onClick={abrir('tarefa', cartao)}
              >
                <span
                  className={`gantt-bolinha materia-cor-${dono?.cor ?? 'cinza'}`}
                  aria-hidden="true"
                />
                <span className="gantt-nome-texto">{cartao.titulo}</span>
              </button>,
              <button
                key={`barra-${cartao.id}`}
                type="button"
                className={`gantt-tarefa materia-cor-${dono?.cor ?? 'cinza'}${
                  tarefa.marco ? ' marco' : ''
                }${cartao.coluna === 'feito' ? ' feita' : ''}${
                  cartao.coluna === 'fazendo' ? ' fazendo' : ''
                }`}
                style={{
                  gridRow,
                  gridColumn: `${coluna(tarefa.de)} / ${coluna(tarefa.ate) + 1}`,
                }}
                title={descricao}
                aria-label={`${descricao}. Mudar as datas`}
                onClick={abrir('tarefa', cartao)}
              >
                {!tarefa.marco && cartao.coluna === 'feito' && '✓'}
              </button>,
            ]
          })}

          {linhas.length === 0 && (
            <p
              className="comu-nota gantt-vazio"
              style={{ gridRow: 3, gridColumn: `1 / ${gantt.dias + 2}` }}
            >
              {filtro
                ? 'Nenhuma tarefa com prazo para essa pessoa.'
                : 'Crie as sprints (＋ Sprint) e ponha prazos nas tarefas do Quadro: elas aparecem aqui, dentro da sprint do prazo.'}
            </p>
          )}
        </div>
      </div>

      <p className="comu-nota">
        Cada tarefa vai do início dela até o prazo; sem início, começa junto com
        a sprint (◆ = só a data de entrega). Clique numa tarefa para mudar as
        datas, ou numa sprint para mudar o tamanho dela.
        {gantt.semData > 0 &&
          ` ${gantt.semData} ${gantt.semData === 1 ? 'tarefa sem prazo não aparece' : 'tarefas sem prazo não aparecem'}.`}
      </p>

      {janela && (
        <JanelaNaPagina
          origem={janela.origem}
          largura={380}
          rotulo={janela.tipo === 'sprint' ? 'Sprint' : 'Datas da tarefa'}
          className="comu-janela"
          aoFechar={() => setJanela(null)}
        >
          {(fechar) =>
            janela.tipo === 'sprint' ? (
              <EditarSprint
                sprint={janela.item}
                aoCancelar={() => fechar()}
                aoSalvar={(sprint) =>
                  fechar(() =>
                    mudar((atual) =>
                      guardarItem(atual, 'sprints', {
                        ...sprint,
                        id: sprint.id ?? novoId(),
                      }),
                    ),
                  )
                }
                aoApagar={
                  janela.item.id
                    ? () =>
                        fechar(() =>
                          mudar((atual) =>
                            apagarItem(atual, 'sprints', janela.item.id),
                          ),
                        )
                    : null
                }
              />
            ) : (
              <DatasDaTarefa
                cartao={janela.item}
                aoCancelar={() => fechar()}
                aoSalvar={(datas) =>
                  fechar(() =>
                    mudar((atual) =>
                      guardarItem(atual, 'cartoes', {
                        ...janela.item,
                        ...datas,
                      }),
                    ),
                  )
                }
              />
            )
          }
        </JanelaNaPagina>
      )}
    </div>
  )
}

/** Criar ou mudar uma sprint: nome, começo e fim (do tamanho que quiser). */
function EditarSprint({ sprint, aoSalvar, aoCancelar, aoApagar }) {
  const [nome, setNome] = useState(sprint.nome)
  const [inicio, setInicio] = useState(sprint.inicio)
  const [fim, setFim] = useState(sprint.fim)
  const valida = nome.trim() && inicio && fim && fim >= inicio
  const duracao = (semanas) => {
    const de = diaDe(inicio)

    if (de) setFim(textoDoDia(somarDias(de, semanas * 7 - 1)))
  }

  return (
    <form
      className="comu-form"
      onSubmit={(evento) => {
        evento.preventDefault()
        if (!valida) return
        aoSalvar({ id: sprint.id, nome: nome.trim(), inicio, fim })
      }}
    >
      <h2>{sprint.id ? 'Mudar sprint' : 'Nova sprint'}</h2>
      <label>
        Nome
        <input
          type="text"
          value={nome}
          maxLength={40}
          autoFocus
          onChange={(evento) => setNome(evento.target.value)}
        />
      </label>
      <div className="gantt-datas">
        <label>
          Começa
          <input
            type="date"
            value={inicio}
            onChange={(evento) => setInicio(evento.target.value)}
          />
        </label>
        <label>
          Termina
          <input
            type="date"
            value={fim}
            min={inicio}
            onChange={(evento) => setFim(evento.target.value)}
          />
        </label>
      </div>
      <div className="gantt-duracoes" role="group" aria-label="Duração">
        {[1, 2, 3, 4].map((semanas) => (
          <button key={semanas} type="button" onClick={() => duracao(semanas)}>
            {semanas} {semanas === 1 ? 'semana' : 'semanas'}
          </button>
        ))}
      </div>
      {inicio && fim && fim < inicio && (
        <p className="comu-nota comu-erro" role="alert">
          O fim tem que ser depois do começo.
        </p>
      )}
      <div className="comu-form-botoes">
        {aoApagar && (
          <button
            type="button"
            className="comu-link comu-perigo comu-secao-apagar"
            onClick={aoApagar}
          >
            Apagar sprint
          </button>
        )}
        <button type="button" className="comu-botao" onClick={aoCancelar}>
          Cancelar
        </button>
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={!valida}
        >
          Salvar
        </button>
      </div>
    </form>
  )
}

/** As datas de uma tarefa no Gantt: quando começa e o prazo. */
function DatasDaTarefa({ cartao, aoSalvar, aoCancelar }) {
  const [inicio, setInicio] = useState(cartao.inicio ?? '')
  const [prazo, setPrazo] = useState(cartao.prazo.slice(0, 10))
  const invalida = inicio && prazo && inicio > prazo

  return (
    <form
      className="comu-form"
      onSubmit={(evento) => {
        evento.preventDefault()
        if (invalida) return
        aoSalvar({
          inicio,
          prazo: prazo
            ? `${prazo}T${cartao.prazo.slice(11) || '23:59:00'}`
            : '',
        })
      }}
    >
      <h2>{cartao.titulo}</h2>
      <div className="gantt-datas">
        <label>
          Começa (opcional)
          <input
            type="date"
            value={inicio}
            max={prazo || undefined}
            onChange={(evento) => setInicio(evento.target.value)}
          />
        </label>
        <label>
          Prazo
          <input
            type="date"
            value={prazo}
            onChange={(evento) => setPrazo(evento.target.value)}
          />
        </label>
      </div>
      {invalida && (
        <p className="comu-nota comu-erro" role="alert">
          O começo tem que ser antes do prazo.
        </p>
      )}
      <div className="comu-form-botoes">
        <button type="button" className="comu-botao" onClick={aoCancelar}>
          Cancelar
        </button>
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={Boolean(invalida)}
        >
          Salvar
        </button>
      </div>
    </form>
  )
}

import { useState } from 'react'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import {
  guardarItem,
  novoId,
  PRIORIDADES,
  secoesDoBacklog,
  TAMANHOS,
  vivos,
} from './grupo'
import {
  itensEmOrdem,
  moverNaFila,
  ordemNoFim,
  resumoDoProjeto,
  situacaoDoItem,
  tarefaDoItem,
  visaoComObjetivo,
} from './itensDoBacklog'
import { EscolherQuemFaz } from './EscolherQuemFaz'
import { sprintsEmOrdem } from './sprintsDoQuadro'
import './FilaDoBacklog.css'

const curta = (texto) =>
  new Date(`${texto.slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  })

const emQuanto = (dias) =>
  dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : `em ${dias} dias`

/**
 * O projeto num olhar: objetivo, próxima entrega, sprint atual e backlog.
 * Os líderes mudam o objetivo ali mesmo (ele fica guardado na Visão do
 * projeto).
 */
export function ResumoDoProjeto({ grupo, podeEditar = false, eu, mudar }) {
  const resumo = resumoDoProjeto(grupo)
  const [editando, setEditando] = useState(false)
  const [objetivo, setObjetivo] = useState('')

  function salvarObjetivo() {
    const texto = objetivo.trim()

    setEditando(false)
    if (!texto || texto === resumo.objetivo) return
    mudar((atual) => {
      const visao = secoesDoBacklog(atual.secoes).secoes.find(
        (secao) => secao.id === 'padrao-visao',
      )
      const base = visao ?? {
        id: 'padrao-visao',
        titulo: 'Visão do projeto',
        texto: '',
        ordem: 1,
      }

      return guardarItem(atual, 'secoes', {
        id: base.id,
        titulo: base.titulo,
        ordem: base.ordem,
        texto: visaoComObjetivo(base.texto, texto),
        autor: eu,
      })
    })
  }
  const { itens } = resumo
  const totalDeItens = itens.backlog + itens.andamento + itens.feito

  return (
    <section className="resumo-projeto" aria-label="O projeto num olhar">
      <div className="resumo-bloco resumo-objetivo">
        <span className="resumo-rotulo">
          Objetivo
          {podeEditar && !editando && (
            <button
              type="button"
              className="comu-link resumo-editar"
              onClick={() => {
                setObjetivo(resumo.objetivo ?? '')
                setEditando(true)
              }}
            >
              {resumo.objetivo ? 'Editar' : 'Escrever'}
            </button>
          )}
        </span>
        {editando ? (
          <form
            className="resumo-objetivo-form"
            onSubmit={(evento) => {
              evento.preventDefault()
              salvarObjetivo()
            }}
          >
            <input
              type="text"
              value={objetivo}
              maxLength={200}
              autoFocus
              aria-label="Objetivo do projeto"
              placeholder="Ex.: app para a turma organizar os estudos"
              onChange={(evento) => setObjetivo(evento.target.value)}
              onKeyDown={(evento) => {
                if (evento.key === 'Escape') setEditando(false)
              }}
            />
            <button type="submit" className="comu-botao comu-botao-forte">
              Salvar
            </button>
            <button
              type="button"
              className="comu-botao"
              onClick={() => setEditando(false)}
            >
              Cancelar
            </button>
          </form>
        ) : resumo.objetivo ? (
          <strong>{resumo.objetivo}</strong>
        ) : (
          <span className="comu-nota">
            {podeEditar
              ? 'Em uma frase: o que o projeto vai entregar. Toque em “Escrever”.'
              : 'Os líderes ainda não escreveram o objetivo.'}
          </span>
        )}
      </div>
      <div className="resumo-bloco">
        <span className="resumo-rotulo">Próxima entrega</span>
        {resumo.proxima ? (
          <>
            <strong>{resumo.proxima.cartao.titulo}</strong>
            <span
              className={`resumo-quando${resumo.proxima.dias <= 1 ? ' perto' : ''}`}
            >
              {emQuanto(resumo.proxima.dias)} ·{' '}
              {curta(resumo.proxima.cartao.prazo)}
            </span>
          </>
        ) : (
          <span className="comu-nota">
            Nenhuma tarefa com prazo pela frente.
          </span>
        )}
      </div>
      <div
        className="resumo-bloco"
        style={
          resumo.sprint?.sprint.cor
            ? { '--cor-sprint': `var(--forte-${resumo.sprint.sprint.cor})` }
            : undefined
        }
      >
        <span className="resumo-rotulo">Sprint atual</span>
        {resumo.sprint ? (
          <>
            <strong>{resumo.sprint.sprint.nome}</strong>
            <span
              className="resumo-barra"
              role="img"
              aria-label={`${resumo.sprint.feitas} de ${resumo.sprint.total} feitas`}
            >
              <span
                style={{
                  width: `${resumo.sprint.total ? (resumo.sprint.feitas / resumo.sprint.total) * 100 : 0}%`,
                }}
              />
            </span>
            <span className="resumo-quando">
              {resumo.sprint.feitas} de {resumo.sprint.total} feitas ·{' '}
              {resumo.sprint.situacao === 'atual'
                ? resumo.sprint.faltam
                  ? `faltam ${resumo.sprint.faltam} ${resumo.sprint.faltam === 1 ? 'dia' : 'dias'}`
                  : 'último dia'
                : `começa em ${curta(resumo.sprint.sprint.inicio)}`}
            </span>
          </>
        ) : (
          <span className="comu-nota">Crie as sprints no Gantt.</span>
        )}
      </div>
      <div className="resumo-bloco">
        <span className="resumo-rotulo">Backlog</span>
        {totalDeItens ? (
          <>
            <strong>
              {itens.backlog} {itens.backlog === 1 ? 'item' : 'itens'} na fila
            </strong>
            <span
              className="resumo-barra resumo-barra-dupla"
              role="img"
              aria-label={`${itens.feito} feitos e ${itens.andamento} em andamento de ${totalDeItens}`}
            >
              <span
                style={{ width: `${(itens.feito / totalDeItens) * 100}%` }}
              />
              <span
                className="andamento"
                style={{ width: `${(itens.andamento / totalDeItens) * 100}%` }}
              />
            </span>
            <span className="resumo-quando">
              {itens.andamento} em andamento · {itens.feito}{' '}
              {itens.feito === 1 ? 'feito' : 'feitos'}
            </span>
          </>
        ) : (
          <span className="comu-nota">Nenhum item ainda.</span>
        )}
      </div>
    </section>
  )
}

/** Criar ou mudar um item do backlog. */
function EditarItem({ item, aoSalvar, aoCancelar, aoApagar }) {
  const [titulo, setTitulo] = useState(item.titulo ?? '')
  const [descricao, setDescricao] = useState(item.descricao ?? '')
  const [prioridade, setPrioridade] = useState(item.prioridade ?? 'media')
  const [tamanho, setTamanho] = useState(item.tamanho ?? '')

  return (
    <form
      className="comu-form"
      onSubmit={(evento) => {
        evento.preventDefault()
        if (!titulo.trim()) return
        aoSalvar({
          titulo: titulo.trim(),
          descricao: descricao.trim() || undefined,
          prioridade,
          tamanho: tamanho || undefined,
        })
      }}
    >
      <h2>{item.id ? 'Item do backlog' : 'Novo item'}</h2>
      <label>
        O que precisa ser entregue
        <input
          type="text"
          value={titulo}
          maxLength={120}
          autoFocus={!item.id}
          placeholder="Ex.: tela de login"
          onChange={(evento) => setTitulo(evento.target.value)}
        />
      </label>
      <label>
        Descrição
        <textarea
          className="comu-descricao"
          value={descricao}
          maxLength={2000}
          rows={4}
          placeholder="Detalhes, critérios de aceite, links…"
          onChange={(evento) => setDescricao(evento.target.value)}
        />
      </label>
      <fieldset className="fila-escolha">
        <legend>Prioridade</legend>
        {PRIORIDADES.map((opcao) => (
          <label key={opcao.id} className={`fila-prioridade ${opcao.id}`}>
            <input
              type="radio"
              name="prioridade"
              checked={prioridade === opcao.id}
              onChange={() => setPrioridade(opcao.id)}
            />
            {opcao.nome}
          </label>
        ))}
      </fieldset>
      <fieldset className="fila-escolha">
        <legend>Tamanho (opcional)</legend>
        {['', ...TAMANHOS].map((opcao) => (
          <label key={opcao || 'nenhum'}>
            <input
              type="radio"
              name="tamanho"
              checked={tamanho === opcao}
              onChange={() => setTamanho(opcao)}
            />
            {opcao || '—'}
          </label>
        ))}
      </fieldset>
      <div className="comu-form-botoes">
        {aoApagar && (
          <button
            type="button"
            className="comu-link comu-perigo comu-secao-apagar"
            onClick={aoApagar}
          >
            Apagar item
          </button>
        )}
        <button type="button" className="comu-botao" onClick={aoCancelar}>
          Cancelar
        </button>
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={!titulo.trim()}
        >
          {item.id ? 'Salvar' : 'Adicionar'}
        </button>
      </div>
    </form>
  )
}

/** Escolher a sprint e quem faz: o item vira tarefa no Quadro e no Gantt. */
function MandarParaSprint({
  item,
  sprints,
  membros,
  cartoes,
  eu,
  aoMandar,
  aoCancelar,
}) {
  const ordem = sprintsEmOrdem(sprints)
  // Só a atual e as próximas (as encerradas já foram)
  const opcoes = ordem.lista.filter((cada) => cada.situacao !== 'encerrada')
  const [sprintId, setSprintId] = useState(opcoes[0]?.sprint.id ?? '')
  const [responsaveis, setResponsaveis] = useState([eu])

  return (
    <form
      className="comu-form"
      onSubmit={(evento) => {
        evento.preventDefault()
        aoMandar({
          sprint: opcoes.find((cada) => cada.sprint.id === sprintId)?.sprint,
          responsaveis,
        })
      }}
    >
      <h2>Mandar para a sprint</h2>
      <p className="comu-nota">
        “{item.titulo}” vira uma tarefa no A fazer do Quadro (e no Gantt), com
        prazo no fim da sprint. Dá para mudar as datas depois.
      </p>
      <fieldset className="fila-sprints">
        <legend>Sprint</legend>
        {opcoes.map(({ sprint, situacao }) => (
          <label
            key={sprint.id}
            style={
              sprint.cor
                ? { '--cor-sprint': `var(--forte-${sprint.cor})` }
                : undefined
            }
          >
            <input
              type="radio"
              name="sprint"
              checked={sprintId === sprint.id}
              onChange={() => setSprintId(sprint.id)}
            />
            <span className="gantt-cor-sprint" aria-hidden="true" />
            <strong>{sprint.nome}</strong>
            <small>
              {curta(sprint.inicio)} a {curta(sprint.fim)}
              {situacao === 'atual' ? ' · atual' : ''}
            </small>
          </label>
        ))}
        <label>
          <input
            type="radio"
            name="sprint"
            checked={sprintId === ''}
            onChange={() => setSprintId('')}
          />
          <strong>Sem prazo</strong>
          <small>
            {opcoes.length
              ? 'fica no quadro da sprint atual'
              : 'crie as sprints no Gantt para escolher uma'}
          </small>
        </label>
      </fieldset>
      <EscolherQuemFaz
        membros={membros}
        responsaveis={responsaveis}
        aoMudar={setResponsaveis}
        cartoes={cartoes}
        periodo={opcoes.find((cada) => cada.sprint.id === sprintId)?.sprint}
      />
      <div className="comu-form-botoes">
        <button type="button" className="comu-botao" onClick={aoCancelar}>
          Cancelar
        </button>
        <button type="submit" className="comu-botao comu-botao-forte">
          Criar a tarefa
        </button>
      </div>
    </form>
  )
}

/** A etiqueta de onde o item está. */
function SituacaoDoItem({ situacao }) {
  if (situacao.tipo === 'backlog') {
    return <span className="fila-situacao">No backlog</span>
  }
  if (situacao.tipo === 'feito') {
    return <span className="fila-situacao feito">✓ Feito</span>
  }

  return (
    <span
      className="fila-situacao andamento"
      style={
        situacao.sprint?.cor
          ? { '--cor-sprint': `var(--forte-${situacao.sprint.cor})` }
          : undefined
      }
    >
      {situacao.sprint && (
        <span className="gantt-cor-sprint" aria-hidden="true" />
      )}
      {situacao.sprint ? `${situacao.sprint.nome} · ` : ''}
      {situacao.coluna}
    </span>
  )
}

/**
 * Os itens do backlog: a fila do que o projeto precisa entregar, por
 * prioridade. Os líderes criam, reordenam e mandam para as sprints; cada
 * item mostra o andamento das tarefas que saíram dele.
 */
export function FilaDoBacklog({ grupo, eu, mudar, podeEditar }) {
  const [janela, setJanela] = useState(null)
  const cartoes = vivos(grupo.cartoes)
  const sprints = vivos(grupo.sprints)
  const membros = grupo.membros.filter((membro) => !membro.saiu)
  const itens = itensEmOrdem(grupo.itens ?? []).map((item) => ({
    item,
    situacao: situacaoDoItem(item, cartoes, sprints),
  }))
  const abertos = itens.filter(({ situacao }) => situacao.tipo !== 'feito')
  const feitos = itens.filter(({ situacao }) => situacao.tipo === 'feito')
  const abrir = (tipo, item) => (evento) =>
    setJanela({
      tipo,
      item,
      origem: evento.currentTarget.getBoundingClientRect(),
    })

  function salvar(item, dados) {
    mudar((atual) => {
      const mudouDePrioridade = item.id && item.prioridade !== dados.prioridade

      return guardarItem(atual, 'itens', {
        ...item,
        ...dados,
        id: item.id ?? novoId(),
        autor: item.autor ?? eu,
        // Mudou de prioridade (ou é novo): vai para o fim da fila dela
        ordem:
          !item.id || mudouDePrioridade
            ? ordemNoFim(atual.itens ?? [], dados.prioridade)
            : item.ordem,
      })
    })
  }

  function mover(item, direcao) {
    mudar((atual) =>
      moverNaFila(atual.itens ?? [], item.id, direcao).reduce(
        (grupoAtual, mudado) => guardarItem(grupoAtual, 'itens', mudado),
        atual,
      ),
    )
  }

  const linha = ({ item, situacao }, posicao, lista) => {
    const anterior = lista[posicao - 1]?.item
    const seguinte = lista[posicao + 1]?.item
    const novaPrioridade = anterior?.prioridade !== item.prioridade

    return [
      novaPrioridade && situacao.tipo !== 'feito' && (
        <li
          key={`titulo-${item.prioridade}`}
          className={`fila-grupo ${item.prioridade}`}
          aria-hidden="true"
        >
          {PRIORIDADES.find((opcao) => opcao.id === item.prioridade)?.nome}
        </li>
      ),
      <li
        key={item.id}
        className={`fila-item ${item.prioridade} ${situacao.tipo}`}
      >
        {podeEditar && situacao.tipo !== 'feito' && (
          <span className="fila-mover">
            <button
              type="button"
              aria-label={`Subir ${item.titulo}`}
              disabled={anterior?.prioridade !== item.prioridade}
              onClick={() => mover(item, -1)}
            >
              ▲
            </button>
            <button
              type="button"
              aria-label={`Descer ${item.titulo}`}
              disabled={seguinte?.prioridade !== item.prioridade}
              onClick={() => mover(item, 1)}
            >
              ▼
            </button>
          </span>
        )}
        <button
          type="button"
          className="fila-titulo"
          title={item.descricao || item.titulo}
          onClick={abrir(podeEditar ? 'editar' : 'ver', item)}
        >
          <span>{item.titulo}</span>
          {item.descricao && (
            <span className="fila-tem-descricao" aria-hidden="true">
              ≡
            </span>
          )}
        </button>
        {item.tamanho && (
          <span className="fila-tamanho" title="Tamanho">
            {item.tamanho}
          </span>
        )}
        <SituacaoDoItem situacao={situacao} />
        {podeEditar && situacao.tipo === 'backlog' && (
          <button
            type="button"
            className="fila-mandar"
            onClick={abrir('mandar', item)}
          >
            Mandar para a sprint →
          </button>
        )}
      </li>,
    ]
  }

  return (
    <section className="fila" aria-labelledby="fila-titulo">
      <header className="fila-topo">
        <h3 id="fila-titulo">
          Itens do backlog <span>{abertos.length}</span>
        </h3>
        {podeEditar && (
          <button
            type="button"
            className="comu-icone-acao comu-icone-pequeno"
            aria-label="Novo item do backlog"
            title="Novo item do backlog"
            onClick={abrir('editar', {
              id: null,
              titulo: '',
              prioridade: 'media',
            })}
          >
            <span aria-hidden="true">＋</span>
          </button>
        )}
      </header>
      {abertos.length ? (
        <ul className="fila-lista">{abertos.flatMap(linha)}</ul>
      ) : (
        <p className="comu-nota">
          {podeEditar
            ? 'O que o projeto precisa entregar, um item por vez (ex.: “tela de login”, “relatório final”). Depois é só mandar para uma sprint: vira tarefa no Quadro e no Gantt.'
            : 'Os líderes ainda não colocaram itens no backlog.'}
        </p>
      )}
      {feitos.length > 0 && (
        <details className="fila-feitos">
          <summary>Feitos ({feitos.length})</summary>
          <ul className="fila-lista">{feitos.flatMap(linha)}</ul>
        </details>
      )}

      {janela && (
        <JanelaNaPagina
          origem={janela.origem}
          largura={400}
          rotulo="Item do backlog"
          className="comu-janela"
          aoFechar={() => setJanela(null)}
        >
          {(fechar) =>
            janela.tipo === 'mandar' ? (
              <MandarParaSprint
                item={janela.item}
                sprints={sprints}
                membros={membros}
                cartoes={cartoes}
                eu={eu}
                aoCancelar={() => fechar()}
                aoMandar={({ sprint, responsaveis }) =>
                  fechar(() =>
                    mudar((atual) =>
                      guardarItem(
                        atual,
                        'cartoes',
                        tarefaDoItem(janela.item, {
                          id: novoId(),
                          sprint,
                          responsaveis,
                          autor: eu,
                        }),
                      ),
                    ),
                  )
                }
              />
            ) : janela.tipo === 'ver' ? (
              <div className="comu-form">
                <h2>{janela.item.titulo}</h2>
                <p className="fila-ver">
                  {janela.item.descricao || 'Sem descrição.'}
                </p>
                <div className="comu-form-botoes">
                  <button
                    type="button"
                    className="comu-botao"
                    onClick={() => fechar()}
                  >
                    Fechar
                  </button>
                </div>
              </div>
            ) : (
              <EditarItem
                item={janela.item}
                aoCancelar={() => fechar()}
                aoSalvar={(dados) => fechar(() => salvar(janela.item, dados))}
                aoApagar={
                  janela.item.id
                    ? () =>
                        fechar(() =>
                          mudar((atual) =>
                            guardarItem(atual, 'itens', {
                              ...janela.item,
                              apagado: true,
                            }),
                          ),
                        )
                    : null
                }
              />
            )
          }
        </JanelaNaPagina>
      )}
    </section>
  )
}

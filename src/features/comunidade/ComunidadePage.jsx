import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useDados } from '../../dados/useDados'
import { nomeDoSemestre } from '../../dados/armazenamento'
import { useGruposDoSemestre } from './agendaDosGrupos'
import Icone from '../../shared/layout/Icone'
import MenuDeOpcoes from '../../shared/components/MenuDeOpcoes'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import { sincronizacaoLigada } from '../../sync/cofre'
import '../../shared/cores.css'
import '../../shared/secao.css'
import {
  COLUNAS,
  apagarItem,
  guardarItem,
  lerCodigo,
  lideresDo,
  novoId,
  secoesDoBacklog,
  vivos,
} from './grupo'
import {
  alterarGrupo,
  criarNovoGrupo,
  entrarComCodigo,
  ligarMateria,
  marcarVisto,
  sairDoGrupo,
  souDono,
  useGrupoAoVivo,
  useMeusGrupos,
} from './meusGrupos'
import { dependentesDe } from './gantt'
import { nomesDeQuemFaz, quemFaz } from './pinturaDeQuemFaz'
import {
  resumoDaSprint,
  sprintsEmOrdem,
  tarefasDoQuadro,
} from './sprintsDoQuadro'
import { EditarEnquete, VotarNaEnquete } from './EnqueteDoRecado'
import {
  enqueteIncompleta,
  enqueteParaSalvar,
  opcoesDeHorario,
} from './enquetes'
import { FilaDoBacklog, ResumoDoProjeto } from './FilaDoBacklog'
import GanttDoGrupo, { TarefaDoGantt } from './GanttDoGrupo'
import {
  acompanharPrincipal,
  apagarComSubtarefas,
  organizarSubtarefas,
  principaisPossiveis,
  progressoDas,
} from './subtarefas'
import Organograma from './Organograma'
import { DisponibilidadeDoGrupo, MinhaDisponibilidade } from './Disponibilidade'
import './ComunidadePage.css'

const CHAVE_DETALHES = 'my-study.comunidade.detalhes'

const ABAS = [
  { id: 'backlog', nome: 'Backlog' },
  { id: 'quadro', nome: 'Quadro' },
  { id: 'gantt', nome: 'Gantt' },
]

const iniciais = (nome) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('')

const hora = (instante) =>
  new Date(instante).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })

const dataCurta = (texto) => {
  const data = new Date(texto)

  if (Number.isNaN(data.getTime())) return ''

  return data.toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })
}

/**
 * O alerta de uma tarefa, como no Post it pessoal: 'amanha', 'hoje' ou
 * 'atrasada' (feita ou sem prazo, nenhum).
 */
function alertaDe(cartao, agora = new Date()) {
  if (!cartao.prazo || cartao.coluna === 'feito') return null

  const vence = quandoVence(cartao.prazo, agora)

  if (vence === 'amanhã') return 'amanha'

  return vence === 'hoje' || vence === 'atrasada' ? vence : null
}

const TEXTO_DO_ALERTA = {
  amanha: 'vence amanhã',
  hoje: 'vence hoje',
  atrasada: 'atrasada',
}

/** Selo "!" pulsando (amanhã, hoje e atrasada), como no Post it pessoal. */
function SeloDeAlerta({ alerta }) {
  return alerta ? (
    <span className="comu-selo" title={TEXTO_DO_ALERTA[alerta]}>
      <span aria-hidden="true">!</span>
      <span className="so-leitor">{TEXTO_DO_ALERTA[alerta]}</span>
    </span>
  ) : null
}

/** Quanto falta para um prazo, curto: "hoje", "amanhã", "em 3 dias". */
function quandoVence(texto, agora = new Date()) {
  const dia = (data) =>
    new Date(data.getFullYear(), data.getMonth(), data.getDate())
  const dias = Math.round((dia(new Date(texto)) - dia(agora)) / 86400000)

  if (dias < 0) return 'atrasada'
  if (dias === 0) return 'hoje'
  if (dias === 1) return 'amanhã'

  return `em ${dias} dias`
}

/** Cor do grupo: a da matéria ligada a ele (se tiver). */
function materiaDoGrupo(item, materias) {
  return item.materiaId
    ? (materias.find((materia) => String(materia.id) === item.materiaId) ??
        null)
    : null
}

/** As matérias que dá para ligar a um grupo (as em curso, mais a atual). */
function materiasParaLigar(materias, atual = null) {
  return materias.filter(
    (materia) => !materia.finalizada || String(materia.id) === atual,
  )
}

/**
 * Comunidade: a tela dos grupos. Em cima, os grupos (clicar abre a tela do
 * grupo) e os ícones de criar e entrar com código; embaixo, um quadro com
 * tudo o que é meu para entregar em todos os grupos, em post-its pequenos,
 * para mover sem precisar abrir cada um.
 */
export default function ComunidadePage() {
  // Só os grupos do semestre escolhido: o de uma matéria acaba com ela
  const grupos = useGruposDoSemestre()
  const todosOsGrupos = useMeusGrupos()
  const { todos, semestre } = useDados()
  const materias = todos.materias
  const navegar = useNavigate()
  const [janela, setJanela] = useState(null)
  const agora = new Date()

  // As tarefas minhas de todos os grupos (as feitas, só as dos últimos dias)
  const minhas = grupos.flatMap((item) =>
    vivos(item.grupo.cartoes)
      .filter(
        (cartao) =>
          cartao.responsaveis.includes(item.membroId) &&
          (cartao.coluna !== 'feito' ||
            Date.now() - cartao.alteradoEm < 7 * 86400000),
      )
      .map((cartao) => ({ ...cartao, item })),
  )

  const abrir = (modo) => (evento) =>
    setJanela({ modo, origem: evento.currentTarget.getBoundingClientRect() })

  return (
    <div className="comu-pagina">
      <h1 className="titulo-pagina">Comunidade</h1>
      <p className="subtitulo-pagina">
        Grupos para os trabalhos em grupo: divida as tarefas, combine os prazos
        e deixe recados para a turma.
      </p>

      {!sincronizacaoLigada ? (
        <p className="comu-aviso">
          A Comunidade usa o mesmo servidor da sincronização, que não está
          configurado neste site.
        </p>
      ) : (
        <>
          <section
            className="secao-caixa comu-caixa"
            aria-labelledby="comu-grupos-titulo"
          >
            <div className="comu-cabecalho">
              <h2 id="comu-grupos-titulo">Meus grupos</h2>
              <div className="comu-cabecalho-acoes">
                <button
                  type="button"
                  className="comu-acao"
                  onClick={abrir('entrar')}
                >
                  <Icone nome="chave" tamanho={16} />
                  Entrar com código
                </button>
                <button
                  type="button"
                  className="comu-acao comu-acao-principal"
                  onClick={abrir('criar')}
                >
                  <Icone nome="mais" tamanho={16} />
                  Novo grupo
                </button>
              </div>
            </div>
            {!grupos.length && (
              <div className="comu-vazio">
                <span className="comu-vazio-icone">
                  <Icone nome="pessoas" tamanho={26} />
                </span>
                {todosOsGrupos.length > 0 ? (
                  <>
                    <p className="comu-vazio-titulo">
                      Nenhum grupo em {nomeDoSemestre(semestre)}
                    </p>
                    <p className="comu-vazio-texto">
                      Os grupos de outros semestres continuam lá: é só trocar o
                      semestre no alto da página.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="comu-vazio-titulo">Nenhum grupo ainda</p>
                    <p className="comu-vazio-texto">
                      Crie um para o próximo trabalho e mande o código para a
                      turma, ou entre com o código de um colega.
                    </p>
                  </>
                )}
              </div>
            )}
            {grupos.length > 0 && (
              <ul className="comu-cartoes-grupo">
                {grupos.map((item) => {
                  const materia = materiaDoGrupo(item, materias)
                  const membros = item.grupo.membros.filter(
                    (membro) => !membro.saiu,
                  )
                  const pendentes = vivos(item.grupo.cartoes).filter(
                    (cartao) =>
                      cartao.coluna !== 'feito' &&
                      cartao.responsaveis.includes(item.membroId),
                  ).length
                  // A próxima tarefa do quadro com prazo (de qualquer um)
                  const proximo = vivos(item.grupo.cartoes)
                    .filter(
                      (cartao) =>
                        cartao.prazo &&
                        cartao.coluna !== 'feito' &&
                        new Date(cartao.prazo) >= agora,
                    )
                    .sort((a, b) => a.prazo.localeCompare(b.prazo))[0]

                  return (
                    <li key={item.codigo}>
                      <Link
                        to={`/comunidade/${item.codigo}`}
                        className={`comu-cartao-grupo${materia ? ` comu-cartao-ligado materia-cor-${materia.cor}` : ''}`}
                      >
                        {item.novidades > 0 && (
                          <span
                            className="comu-novidades"
                            title={`${item.novidades} ${item.novidades === 1 ? 'novidade' : 'novidades'} nas suas atividades`}
                          >
                            {item.novidades}
                          </span>
                        )}
                        {materia && (
                          <span className="comu-cartao-materia">
                            {materia.nome}
                          </span>
                        )}
                        <strong>{item.grupo.nome || 'Grupo'}</strong>
                        <span className="comu-avatares">
                          {membros.slice(0, 6).map((membro) => (
                            <span
                              key={membro.id}
                              className={`comu-avatar materia-cor-${membro.cor}`}
                              title={membro.nome}
                            >
                              {iniciais(membro.nome)}
                            </span>
                          ))}
                        </span>
                        <small>
                          {pendentes
                            ? `${pendentes} ${pendentes === 1 ? 'tarefa sua' : 'tarefas suas'}`
                            : 'Nada pendente com você'}
                        </small>
                        {proximo && (
                          <small>
                            📅 {proximo.titulo} · {dataCurta(proximo.prazo)}
                          </small>
                        )}
                        {item.situacao.erro && (
                          <small className="comu-erro">
                            ⚠ {item.situacao.erro}
                          </small>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {janela && (
            <JanelaNaPagina
              origem={janela.origem}
              largura={380}
              rotulo={
                janela.modo === 'criar' ? 'Criar grupo' : 'Entrar com código'
              }
              className="comu-janela"
              aoFechar={() => setJanela(null)}
            >
              {(fechar) => (
                <NovoGrupo
                  modo={janela.modo}
                  materias={materiasParaLigar(materias)}
                  nomeSugerido={todosOsGrupos.at(-1)?.meuNome ?? ''}
                  aoEntrar={(codigo) =>
                    fechar(() => navegar(`/comunidade/${codigo}`))
                  }
                  aoCancelar={() => fechar()}
                />
              )}
            </JanelaNaPagina>
          )}

          {grupos.length > 0 && (
            <section
              className="secao-caixa comu-caixa"
              aria-labelledby="comu-minhas-titulo"
            >
              <h2 id="comu-minhas-titulo">Minhas entregas nos grupos</h2>
              <p className="comu-nota">
                O que está com você em todos os grupos. Mova por aqui; quem está
                no grupo vê na hora.
              </p>
              <div className="comu-quadro">
                {COLUNAS.map((coluna) => {
                  const daColuna = minhas
                    .filter((cartao) => cartao.coluna === coluna.id)
                    .sort(
                      (a, b) =>
                        (a.prazo || '9').localeCompare(b.prazo || '9') ||
                        a.alteradoEm - b.alteradoEm,
                    )
                  const porGrupo = grupos
                    .map((item) => ({
                      item,
                      cartoes: daColuna.filter(
                        (cartao) => cartao.item.codigo === item.codigo,
                      ),
                    }))
                    .filter((bloco) => bloco.cartoes.length)

                  return (
                    <section
                      key={coluna.id}
                      className={`comu-coluna comu-coluna-${coluna.id}`}
                      aria-label={coluna.nome}
                    >
                      <h3>
                        {coluna.nome} <span>{daColuna.length}</span>
                      </h3>
                      {porGrupo.map(({ item, cartoes }) => {
                        const materia = materiaDoGrupo(item, materias)
                        const eu = item.grupo.membros.find(
                          (membro) => membro.id === item.membroId,
                        )
                        const cor = materia?.cor ?? eu?.cor ?? 'amarelo'

                        return (
                          <div key={item.codigo} className="comu-mini-grupo">
                            <Link
                              to={`/comunidade/${item.codigo}`}
                              className={`comu-mini-rotulo materia-cor-${cor}`}
                            >
                              <span aria-hidden="true" />
                              {item.grupo.nome || 'Grupo'}
                            </Link>
                            <ul className="comu-mini-lista">
                              {cartoes.map((cartao) => (
                                <MiniPostIt
                                  key={cartao.id}
                                  cartao={cartao}
                                  cor={cor}
                                  agora={agora}
                                />
                              ))}
                            </ul>
                          </div>
                        )
                      })}
                      {!daColuna.length && (
                        <p className="comu-nota">
                          {coluna.id === 'afazer'
                            ? 'Nada novo com você. 🎉'
                            : 'Nada aqui.'}
                        </p>
                      )}
                    </section>
                  )
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}

/** Post-it pequeno (como os da aba Post it) de uma tarefa minha num grupo. */
function MiniPostIt({ cartao, cor, agora }) {
  const { item } = cartao
  const vence =
    cartao.prazo && cartao.coluna !== 'feito'
      ? quandoVence(cartao.prazo, agora)
      : null
  // O cartão como ele é no grupo (sem o grupo junto)
  const limpo = Object.fromEntries(
    Object.entries(cartao).filter(([campo]) => campo !== 'item'),
  )
  const mover = (destino) =>
    alterarGrupo(item.codigo, (atual) =>
      guardarItem(atual, 'cartoes', { ...limpo, coluna: destino }),
    )
  const alerta = alertaDe(cartao, agora)

  return (
    <li
      className={`comu-mini materia-cor-${cor}${alerta ? ` alerta-${alerta}` : ''}`}
      title={`${cartao.titulo}${vence ? ` · ${vence}` : ''}`}
    >
      <SeloDeAlerta alerta={alerta} />
      <Link to={`/comunidade/${item.codigo}`} className="comu-mini-titulo">
        {cartao.titulo}
      </Link>
      {vence && (
        <span className="comu-mini-data">
          {new Date(cartao.prazo).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
          })}
        </span>
      )}
      <span className="comu-mini-acoes">
        <MenuDeOpcoes
          rotulo={`Mover ${cartao.titulo} para`}
          valor={cartao.coluna}
          opcoes={COLUNAS.map((opcao) => ({
            valor: opcao.id,
            titulo: opcao.nome,
          }))}
          aoMudar={mover}
          tamanho={13}
        />
      </span>
    </li>
  )
}

/** A tela de um grupo (aberta pela Comunidade). */
export function PaginaDoGrupo() {
  const { codigo } = useParams()
  const grupos = useMeusGrupos()
  const item = grupos.find((outro) => outro.codigo === codigo)

  if (!item) return <Navigate to="/comunidade" replace />

  return (
    <div className="comu-pagina">
      <Link to="/comunidade" className="comu-voltar">
        ← Comunidade
      </Link>
      <Grupo key={item.codigo} item={item} />
    </div>
  )
}

/** Escolher a matéria do grupo (o grupo ganha a cor dela). */
function EscolherMateria({ materias, valor, aoMudar, id }) {
  return (
    <select
      id={id}
      value={valor ?? ''}
      onChange={(evento) => aoMudar(evento.target.value || null)}
    >
      <option value="">Nenhuma</option>
      {materias.map((materia) => (
        <option key={materia.id} value={String(materia.id)}>
          {materia.nome}
        </option>
      ))}
    </select>
  )
}

/** Criar um grupo ou entrar com um código (dentro da janelinha). */
function NovoGrupo({ modo, materias, nomeSugerido, aoEntrar, aoCancelar }) {
  const [nomeDoGrupo, setNomeDoGrupo] = useState('')
  const [codigo, setCodigo] = useState('')
  const [meuNome, setMeuNome] = useState(nomeSugerido)
  const [materiaId, setMateriaId] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState(null)
  const criar = modo === 'criar'

  async function enviar(evento) {
    evento.preventDefault()
    if (!meuNome.trim()) return
    setOcupado(true)
    setErro(null)
    try {
      if (criar) {
        const novo = await criarNovoGrupo(nomeDoGrupo, meuNome, materiaId)

        aoEntrar(lerCodigo(novo))
      } else {
        await entrarComCodigo(codigo, meuNome, materiaId)
        aoEntrar(lerCodigo(codigo))
      }
    } catch (falha) {
      setErro(falha.message)
      setOcupado(false)
    }
  }

  return (
    <form className="comu-form" onSubmit={enviar}>
      <h2>{criar ? 'Criar grupo' : 'Entrar com código'}</h2>
      <p className="comu-nota">
        {criar
          ? 'Depois é só mandar o código do grupo para a turma.'
          : 'Cole o código que um colega mandou.'}
      </p>
      {criar ? (
        <label>
          Nome do grupo
          <input
            type="text"
            value={nomeDoGrupo}
            maxLength={60}
            autoFocus
            placeholder="Ex.: Projeto Integrador"
            onChange={(evento) => setNomeDoGrupo(evento.target.value)}
          />
        </label>
      ) : (
        <label>
          Código de entrada
          <input
            type="text"
            value={codigo}
            autoFocus
            placeholder="GRUP-XXXX-XXXX-XXXX-XXXX-XXXX"
            autoCapitalize="characters"
            onChange={(evento) => setCodigo(evento.target.value)}
          />
        </label>
      )}
      <label>
        Seu nome no grupo
        <input
          type="text"
          value={meuNome}
          maxLength={40}
          placeholder="Como a turma te chama"
          onChange={(evento) => setMeuNome(evento.target.value)}
        />
      </label>
      <label>
        Matéria (opcional)
        <EscolherMateria
          materias={materias}
          valor={materiaId}
          aoMudar={setMateriaId}
        />
        <small className="comu-nota">
          O grupo fica com a cor da matéria. Só você vê essa ligação.
        </small>
      </label>
      {erro && (
        <p className="comu-nota comu-erro" role="alert">
          {erro}
        </p>
      )}
      <div className="comu-form-botoes">
        <button type="button" className="comu-botao" onClick={aoCancelar}>
          Cancelar
        </button>
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={
            ocupado ||
            !meuNome.trim() ||
            (criar ? !nomeDoGrupo.trim() : !codigo.trim())
          }
        >
          {ocupado ? 'Um instante…' : criar ? 'Criar' : 'Entrar'}
        </button>
      </div>
    </form>
  )
}

/** Um grupo aberto: cabeçalho com código e membros, e as quatro abas. */
function Grupo({ item }) {
  const { codigo, codigoFormatado, membroId, grupo, situacao } = item
  const { todos } = useDados()
  const materia = materiaDoGrupo(item, todos.materias)
  const [aba, setAba] = useState('backlog')
  // Painel de membros, código e matéria: começa fechado (lembra a escolha)
  const [detalhes, setDetalhes] = useState(() => {
    try {
      return localStorage.getItem(CHAVE_DETALHES) === 'aberto'
    } catch {
      return false
    }
  })
  const alternarDetalhes = (abertos) => {
    setDetalhes(abertos)
    try {
      localStorage.setItem(CHAVE_DETALHES, abertos ? 'aberto' : 'fechado')
    } catch {
      // tanto faz
    }
  }
  // A janela do mural de recados (sai do ícone)
  const [recados, setRecados] = useState(null)
  const [disponivel, setDisponivel] = useState(null)
  const preenchi = (grupo.disponibilidade ?? []).some(
    (item) => item.id === membroId && item.horas.length,
  )
  const quantosRecados = vivos(grupo.recados).length
  const [copiado, setCopiado] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const membros = grupo.membros.filter((membro) => !membro.saiu)
  const membroDe = (id) => grupo.membros.find((membro) => membro.id === id)
  const mudar = (mudanca) => alterarGrupo(codigo, mudanca)
  const navegar = useNavigate()

  useGrupoAoVivo(codigo)

  // Com o grupo aberto, o que chega já conta como visto
  const { novidades } = item

  useEffect(() => {
    marcarVisto(codigo)
  }, [codigo, novidades])

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigoFormatado)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      // Sem área de transferência: o código está à vista para copiar
    }
  }

  return (
    <section
      className={`secao-caixa comu-caixa comu-grupo${materia ? ` comu-grupo-ligado materia-cor-${materia.cor}` : ''}`}
      aria-labelledby="comu-grupo-titulo"
    >
      {/* Barra do grupo, numa linha: quem é o grupo à esquerda; as abas e
          os ícones à direita. Código, membros e matéria ficam no painel
          que abre pelo botão dos membros. */}
      <header className="comu-barra">
        <div className="comu-barra-grupo">
          <h1 id="comu-grupo-titulo" className="titulo-pagina">
            {grupo.nome || 'Grupo'}
          </h1>
          <span
            className={`comu-ponto-situacao${
              situacao.erro ? ' erro' : situacao.ocupado ? ' ocupado' : ''
            }`}
            role="status"
            title={
              situacao.erro
                ? `⚠ ${situacao.erro}`
                : situacao.ocupado
                  ? 'Atualizando…'
                  : situacao.em
                    ? `Atualizado às ${hora(situacao.em)}`
                    : 'Conectando…'
            }
          >
            <span className="so-leitor">
              {situacao.erro
                ? situacao.erro
                : situacao.em
                  ? `Atualizado às ${hora(situacao.em)}`
                  : ''}
            </span>
          </span>
          <button
            type="button"
            className="comu-detalhes-fechados"
            aria-expanded={detalhes}
            aria-controls="comu-detalhes"
            title={detalhes ? 'Recolher' : 'Membros, código e matéria'}
            onClick={() => alternarDetalhes(!detalhes)}
          >
            <span className="comu-avatares" aria-hidden="true">
              {membros.slice(0, 5).map((membro) => (
                <span
                  key={membro.id}
                  className={`comu-avatar materia-cor-${membro.cor}`}
                >
                  {iniciais(membro.nome)}
                </span>
              ))}
            </span>
            {membros.length}
            <span aria-hidden="true">{detalhes ? '▴' : '▾'}</span>
          </button>
          {materia && (
            <span className="comu-barra-materia" title="Matéria do grupo">
              {materia.nome}
            </span>
          )}
        </div>

        <div className="comu-barra-acoes">
          <div className="comu-abas" role="tablist">
            {ABAS.map((opcao) => (
              <button
                key={opcao.id}
                type="button"
                role="tab"
                aria-selected={aba === opcao.id}
                onClick={() => setAba(opcao.id)}
              >
                {opcao.nome}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="comu-recados-icone"
            aria-label={`Recados (${quantosRecados})`}
            title="Recados"
            onClick={(evento) =>
              setRecados(evento.currentTarget.getBoundingClientRect())
            }
          >
            <span aria-hidden="true">📌</span>
            {quantosRecados > 0 && (
              <span className="comu-recados-conta" aria-hidden="true">
                {quantosRecados}
              </span>
            )}
          </button>
          <button
            type="button"
            className="comu-recados-icone"
            aria-label="Minha disponibilidade"
            title={
              preenchi
                ? 'Minha disponibilidade'
                : 'Preencha sua disponibilidade'
            }
            onClick={(evento) =>
              setDisponivel(evento.currentTarget.getBoundingClientRect())
            }
          >
            <span aria-hidden="true">🗓️</span>
            {!preenchi && (
              <span
                className="comu-recados-conta comu-aviso-pendente"
                aria-hidden="true"
              >
                !
              </span>
            )}
          </button>
        </div>
      </header>

      {detalhes && (
        <div id="comu-detalhes" className="comu-detalhes">
          <ul className="comu-membros" aria-label="Membros">
            {membros.map((membro) => (
              <li
                key={membro.id}
                className={`materia-cor-${membro.cor}`}
                title={membro.nome}
              >
                <span className="comu-avatar" aria-hidden="true">
                  {iniciais(membro.nome)}
                </span>
                {membro.nome}
                {membro.id === membroId && <small> (você)</small>}
              </li>
            ))}
          </ul>
          <div className="comu-detalhes-linha">
            {souDono(item) ? (
              <p className="comu-codigo">
                Código: <code>{codigoFormatado}</code>
                <button type="button" className="comu-link" onClick={copiar}>
                  {copiado ? 'Copiado!' : 'Copiar'}
                </button>
              </p>
            ) : (
              <p className="comu-codigo">
                Para chamar mais alguém, peça o código a quem criou o grupo.
              </p>
            )}
            <label className="comu-grupo-materia">
              Matéria
              <EscolherMateria
                materias={materiasParaLigar(todos.materias, item.materiaId)}
                valor={item.materiaId}
                aoMudar={(id) => ligarMateria(codigo, id)}
              />
            </label>
          </div>
        </div>
      )}

      {disponivel && (
        <JanelaNaPagina
          origem={disponivel}
          largura={560}
          rotulo="Minha disponibilidade"
          className="comu-janela"
          aoFechar={() => setDisponivel(null)}
        >
          {(fechar) => (
            <MinhaDisponibilidade
              grupo={grupo}
              eu={membroId}
              mudar={mudar}
              aoFechar={fechar}
            />
          )}
        </JanelaNaPagina>
      )}

      {recados && (
        <JanelaNaPagina
          origem={recados}
          largura={720}
          rotulo="Recados"
          className="comu-janela comu-janela-recados"
          aoFechar={() => setRecados(null)}
        >
          {(fechar) => (
            <>
              <header className="comu-janela-topo">
                <h2>Recados</h2>
                <button
                  type="button"
                  className="comu-fechar"
                  aria-label="Fechar"
                  onClick={() => fechar()}
                >
                  ×
                </button>
              </header>
              <Recados
                grupo={grupo}
                membroDe={membroDe}
                eu={membroId}
                mudar={mudar}
              />
            </>
          )}
        </JanelaNaPagina>
      )}

      <div className="comu-conteudo" key={aba}>
        {aba === 'quadro' && (
          <Quadro
            grupo={grupo}
            membros={membros}
            membroDe={membroDe}
            eu={membroId}
            mudar={mudar}
          />
        )}
        {aba === 'gantt' && (
          <GanttDoGrupo
            grupo={grupo}
            eu={membroId}
            membros={membros}
            membroDe={membroDe}
            mudar={mudar}
          />
        )}
        {aba === 'backlog' && (
          <Backlog
            grupo={grupo}
            membroDe={membroDe}
            eu={membroId}
            mudar={mudar}
          />
        )}
      </div>

      <footer className="comu-rodape">
        {saindo ? (
          <span role="alert">
            Sair de “{grupo.nome}”? Dá para voltar com o código.{' '}
            <button
              type="button"
              className="comu-link comu-perigo"
              onClick={() =>
                sairDoGrupo(codigo).then(() =>
                  navegar('/comunidade', { replace: true }),
                )
              }
            >
              Sair
            </button>{' '}
            <button
              type="button"
              className="comu-link"
              onClick={() => setSaindo(false)}
            >
              Cancelar
            </button>
          </span>
        ) : (
          <button
            type="button"
            className="comu-link comu-perigo"
            onClick={() => setSaindo(true)}
          >
            Sair do grupo
          </button>
        )}
      </footer>
    </section>
  )
}

function Avatares({ ids, membroDe }) {
  return (
    <span className="comu-avatares">
      {ids.map((id) => {
        const membro = membroDe(id)

        return membro ? (
          <span
            key={id}
            className={`comu-avatar materia-cor-${membro.cor}`}
            title={membro.nome}
          >
            {iniciais(membro.nome)}
          </span>
        ) : null
      })}
    </span>
  )
}

/**
 * Quem faz, no pé do post-it (pequeno): até 2 bolinhas e "+N" para o resto;
 * se é o grupo todo, só 👥.
 */
function QuemNoPostIt({ cartao, membros, membroDe }) {
  const quem = quemFaz(cartao, membros)
  const nomes = nomesDeQuemFaz(quem)

  if (quem.tipo === 'grupo') {
    return (
      <span className="comu-quem-mini" title={`Quem faz: ${nomes}`}>
        <span className="comu-todos">👥</span>
      </span>
    )
  }

  const ids = quem.membros.map((membro) => membro.id)

  return (
    <span className="comu-quem-mini" title={`Quem faz: ${nomes}`}>
      <Avatares ids={ids.slice(0, 2)} membroDe={membroDe} />
      {ids.length > 2 && <span className="comu-mais">+{ids.length - 2}</span>}
    </span>
  )
}

/** Quadro de post-its do grupo: A fazer, Fazendo e Feito. */
function Quadro({ grupo, membros, membroDe, eu, mudar }) {
  const [janela, setJanela] = useState(null)
  const [alvo, setAlvo] = useState(null)
  // Qual sprint está à mostra (undefined = segue a atual, que muda sozinha)
  const [vendo, setVendo] = useState(undefined)
  const cartoes = vivos(grupo.cartoes)
  // No quadro vão as principais; as subtarefas ficam dentro delas
  const { principais, filhas } = organizarSubtarefas(cartoes)
  const ordem = sprintsEmOrdem(vivos(grupo.sprints))
  const comSprints = ordem.lista.length > 0
  const posicoes = [
    ...ordem.lista.map((_, posicao) => posicao),
    ...(ordem.indiceAtual === null ? [null] : []),
  ]
  const sprintVista =
    vendo !== undefined && posicoes.includes(vendo) ? vendo : ordem.indiceAtual
  const itens = comSprints
    ? tarefasDoQuadro(principais, ordem, sprintVista)
    : principais.map((cartao) => ({ cartao }))
  const veioDe = new Map(
    itens.map(({ cartao, veioDe: origem }) => [cartao.id, origem]),
  )
  const doQuadro = itens.map(({ cartao }) => cartao)
  const sprint = sprintVista === null ? null : ordem.lista[sprintVista]

  function mover(cartao, coluna) {
    mudar((atual) => guardarItem(atual, 'cartoes', { ...cartao, coluna }))
  }

  const abrir = (cartao) => (evento) =>
    setJanela({
      cartao,
      origem: evento.currentTarget.getBoundingClientRect(),
    })
  // Subtarefa nova: já presa à principal, com as datas dela
  const novaSubtarefa = (pai) =>
    abrir({
      id: null,
      titulo: '',
      responsaveis: [eu],
      inicio: pai.inicio ?? '',
      prazo: pai.prazo ?? '',
      depende: [],
      pai: pai.id,
    })

  const posicao = posicoes.indexOf(sprintVista)
  const ir = (passo) => setVendo(posicoes[posicao + passo])
  const resumo = comSprints
    ? resumoDaSprint(principais, ordem, sprintVista)
    : null
  const curtaDe = (texto) =>
    new Date(`${texto}T12:00:00`).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
    })
  const faltam = sprint
    ? Math.round(
        (sprint.ate - new Date(new Date().setHours(0, 0, 0, 0))) / 86400000,
      )
    : 0
  const encerradas = ordem.lista
    .map((item, indice) => ({ item, indice }))
    .filter(({ item }) => item.situacao === 'encerrada')
    .reverse()

  return (
    <>
      {comSprints ? (
        <div className="comu-sprint-topo">
          <button
            type="button"
            className="comu-sprint-seta"
            aria-label="Sprint anterior"
            disabled={posicao <= 0}
            onClick={() => ir(-1)}
          >
            ‹
          </button>
          <div className="comu-sprint-info">
            <span className="comu-sprint-linha">
              {sprint?.sprint.cor && (
                <span
                  className="gantt-cor-sprint"
                  style={{
                    '--cor-sprint': `var(--forte-${sprint.sprint.cor})`,
                  }}
                  aria-hidden="true"
                />
              )}
              <strong>
                {sprint ? sprint.sprint.nome : 'Sem sprint ativa'}
              </strong>
              {sprint && (
                <span className={`comu-sprint-situacao ${sprint.situacao}`}>
                  {sprint.situacao === 'atual'
                    ? 'Atual'
                    : sprint.situacao === 'encerrada'
                      ? 'Encerrada · histórico'
                      : sprintVista === ordem.indiceAtual
                        ? `Começa em ${curtaDe(sprint.sprint.inicio)}`
                        : 'Próxima'}
                </span>
              )}
            </span>
            <small>
              {sprint
                ? `${curtaDe(sprint.sprint.inicio)} a ${curtaDe(sprint.sprint.fim)}${
                    sprint.situacao === 'atual'
                      ? faltam
                        ? ` · faltam ${faltam} ${faltam === 1 ? 'dia' : 'dias'}`
                        : ' · último dia'
                      : ''
                  }`
                : 'Todas as sprints acabaram: crie a próxima no Gantt. Aqui fica o que não terminou e o que não tem data.'}
            </small>
            {resumo && resumo.total > 0 && (
              <span
                className="comu-sprint-progresso"
                role="img"
                aria-label={`${resumo.feitas} de ${resumo.total} feitas`}
              >
                <span
                  style={{
                    width: `${(resumo.feitas / resumo.total) * 100}%`,
                  }}
                />
              </span>
            )}
          </div>
          <button
            type="button"
            className="comu-sprint-seta"
            aria-label="Próxima sprint"
            disabled={posicao >= posicoes.length - 1}
            onClick={() => ir(1)}
          >
            ›
          </button>
          {sprintVista !== ordem.indiceAtual && (
            <button
              type="button"
              className="comu-link"
              onClick={() => setVendo(undefined)}
            >
              Voltar para a atual
            </button>
          )}
          {encerradas.length > 0 && (
            <details className="comu-historico">
              <summary>Histórico ({encerradas.length})</summary>
              <ul>
                {encerradas.map(({ item, indice }) => {
                  const dela = resumoDaSprint(principais, ordem, indice)

                  return (
                    <li key={item.sprint.id}>
                      <button type="button" onClick={() => setVendo(indice)}>
                        <strong>{item.sprint.nome}</strong>
                        <small>
                          {curtaDe(item.sprint.inicio)}–
                          {curtaDe(item.sprint.fim)} · {dela.feitas} de{' '}
                          {dela.total} feitas
                          {dela.naoFeitas > 0 &&
                            ` · ${dela.naoFeitas} passou para a seguinte`}
                        </small>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </details>
          )}
        </div>
      ) : (
        <p className="comu-nota">
          Crie as sprints no Gantt para o quadro se organizar por sprint: cada
          uma tem o seu quadro e, quando acaba, a próxima começa sozinha.
        </p>
      )}
      {sprint?.situacao === 'encerrada' && (
        <p className="comu-nota comu-sprint-aviso">
          Esta sprint já acabou e fica no histórico. O que não ficou pronto
          passou para o quadro da sprint atual (com ↩).
        </p>
      )}
      <div className="comu-quadro">
        {COLUNAS.map((coluna) => {
          const daColuna = doQuadro
            .filter((cartao) => cartao.coluna === coluna.id)
            .sort((a, b) => a.alteradoEm - b.alteradoEm)

          return (
            <section
              key={coluna.id}
              className={`comu-coluna comu-coluna-${coluna.id}${alvo === coluna.id ? ' alvo' : ''}`}
              aria-label={coluna.nome}
              onDragOver={(evento) => {
                evento.preventDefault()
                setAlvo(coluna.id)
              }}
              onDragLeave={() => setAlvo(null)}
              onDrop={(evento) => {
                evento.preventDefault()
                setAlvo(null)
                const cartao = cartoes.find(
                  (outro) =>
                    outro.id === evento.dataTransfer.getData('text/plain'),
                )

                if (cartao) mover(cartao, coluna.id)
              }}
            >
              <h3 className="comu-coluna-topo">
                <span>
                  {coluna.nome} <span>{daColuna.length}</span>
                </span>
                {coluna.id === 'afazer' && sprint?.situacao !== 'encerrada' && (
                  <button
                    type="button"
                    className="comu-icone-acao comu-icone-pequeno"
                    aria-label="Nova tarefa"
                    title="Nova tarefa"
                    onClick={(evento) =>
                      setJanela({
                        cartao: {
                          id: null,
                          titulo: '',
                          responsaveis: [eu],
                          inicio: '',
                          // No quadro de uma sprint, a tarefa já cai nela
                          prazo: sprint?.sprint.fim
                            ? `${sprint.sprint.fim}T23:59:00`
                            : '',
                          depende: [],
                        },
                        origem: evento.currentTarget.getBoundingClientRect(),
                      })
                    }
                  >
                    <span aria-hidden="true">＋</span>
                  </button>
                )}
              </h3>
              <ul className="comu-mini-lista">
                {daColuna.map((cartao) => {
                  const cor = membroDe(cartao.responsaveis[0])?.cor ?? 'amarelo'
                  const alerta = alertaDe(cartao)
                  const subs = filhas.get(cartao.id)
                  const progresso = progressoDas(subs)

                  return (
                    <li
                      key={cartao.id}
                      className={`comu-mini comu-mini-grande materia-cor-${cor}${
                        cartao.responsaveis.includes(eu) ? ' meu' : ''
                      }${alerta ? ` alerta-${alerta}` : ''}${subs ? ' com-sub' : ''}`}
                      title={cartao.titulo}
                      draggable
                      onDragStart={(evento) =>
                        evento.dataTransfer.setData('text/plain', cartao.id)
                      }
                    >
                      <SeloDeAlerta alerta={alerta} />
                      <button
                        type="button"
                        className="comu-mini-abrir"
                        title="Editar tarefa"
                        onClick={abrir(cartao)}
                      >
                        <span className="comu-mini-titulo">
                          {cartao.titulo}
                        </span>
                        {cartao.descricao && (
                          <span
                            className="comu-tem-descricao"
                            title={cartao.descricao}
                            aria-hidden="true"
                          >
                            ≡
                          </span>
                        )}
                      </button>
                      {subs && (
                        <ul
                          className="comu-sub-lista"
                          aria-label={`Subtarefas de ${cartao.titulo}`}
                        >
                          {subs.map((sub) => {
                            const feita = sub.coluna === 'feito'
                            const alertaDaSub = feita ? null : alertaDe(sub)

                            return (
                              <li
                                key={sub.id}
                                className={`comu-sub${feita ? ' feita' : ''}${
                                  alertaDaSub ? ` alerta-${alertaDaSub}` : ''
                                }${sub.responsaveis.includes(eu) ? ' minha' : ''}`}
                              >
                                <button
                                  type="button"
                                  className="comu-sub-marcar"
                                  aria-pressed={feita}
                                  aria-label={`${sub.titulo}: ${feita ? 'feita (desmarcar)' : 'marcar como feita'}`}
                                  onClick={() =>
                                    mover(sub, feita ? 'afazer' : 'feito')
                                  }
                                >
                                  {feita ? '✓' : ''}
                                </button>
                                <button
                                  type="button"
                                  className="comu-sub-titulo"
                                  title={`${sub.titulo} (editar)`}
                                  onClick={abrir(sub)}
                                >
                                  {sub.titulo}
                                </button>
                                <QuemNoPostIt
                                  cartao={sub}
                                  membros={membros}
                                  membroDe={membroDe}
                                />
                              </li>
                            )
                          })}
                        </ul>
                      )}
                      {veioDe.get(cartao.id) && (
                        <span
                          className="comu-veio"
                          title={`Não ficou pronta na ${veioDe.get(cartao.id)}`}
                        >
                          ↩ {veioDe.get(cartao.id)}
                        </span>
                      )}
                      <span className="comu-mini-pe">
                        <QuemNoPostIt
                          cartao={cartao}
                          membros={membros}
                          membroDe={membroDe}
                        />
                        {subs && (
                          <span
                            className="comu-sub-progresso"
                            title={`${progresso.feitas} de ${progresso.total} subtarefas feitas`}
                          >
                            {progresso.feitas}/{progresso.total}
                          </span>
                        )}
                        {cartao.prazo && (
                          <span className="comu-mini-data">
                            {new Date(cartao.prazo).toLocaleDateString(
                              'pt-BR',
                              { day: '2-digit', month: '2-digit' },
                            )}
                          </span>
                        )}
                      </span>
                      {/* Como no Post it pessoal: aparecem ao passar o
                          mouse (apagar fica dentro da tarefa) */}
                      <span className="comu-mini-acoes">
                        <button
                          type="button"
                          aria-label={`Editar ${cartao.titulo}`}
                          title="Editar"
                          onClick={abrir(cartao)}
                        >
                          <Icone nome="lapis" tamanho={12} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Nova subtarefa em ${cartao.titulo}`}
                          title="Nova subtarefa"
                          onClick={novaSubtarefa(cartao)}
                        >
                          <Icone nome="mais" tamanho={12} />
                        </button>
                        <MenuDeOpcoes
                          rotulo={`Mover ${cartao.titulo} para`}
                          valor={coluna.id}
                          opcoes={COLUNAS.map((opcao) => ({
                            valor: opcao.id,
                            titulo: opcao.nome,
                          }))}
                          aoMudar={(destino) => mover(cartao, destino)}
                          tamanho={13}
                        />
                      </span>
                    </li>
                  )
                })}
              </ul>
              {!daColuna.length && <p className="comu-nota">Nada aqui.</p>}
            </section>
          )
        })}
      </div>

      {janela && (
        <JanelaNaPagina
          origem={janela.origem}
          largura={460}
          rotulo={janela.cartao.id ? 'Tarefa' : 'Nova tarefa'}
          className="comu-janela"
          aoFechar={() => setJanela(null)}
        >
          {(fechar) => (
            <TarefaDoGantt
              cartao={janela.cartao}
              membros={membros}
              principais={principaisPossiveis(janela.cartao, cartoes)}
              cartoes={cartoes}
              sprints={vivos(grupo.sprints)}
              prazoObrigatorio={false}
              comDependencias={false}
              outras={cartoes.filter(
                (outra) =>
                  outra.id !== janela.cartao.id &&
                  (!janela.cartao.id ||
                    !dependentesDe(janela.cartao.id, cartoes).has(outra.id)),
              )}
              aoCancelar={() => fechar()}
              aoApagar={
                janela.cartao.id
                  ? () =>
                      fechar(() =>
                        mudar((atual) =>
                          apagarComSubtarefas(atual, janela.cartao.id),
                        ),
                      )
                  : null
              }
              aoSalvar={(dados) =>
                fechar(() =>
                  mudar((atual) => {
                    const depois = janela.cartao.id
                      ? { ...janela.cartao, ...dados }
                      : {
                          id: novoId(),
                          coluna: 'afazer',
                          autor: eu,
                          ...dados,
                        }

                    // Mudou as datas da principal: as subtarefas acompanham
                    return acompanharPrincipal(
                      guardarItem(atual, 'cartoes', depois),
                      janela.cartao,
                      depois,
                    )
                  }),
                )
              }
            />
          )}
        </JanelaNaPagina>
      )}
    </>
  )
}

/**
 * Recados do grupo: um mural de post-its. Qualquer um prega um recado (＋),
 * fixa no começo do mural (📌) ou tira. Clicar abre o recado inteiro.
 */
function Recados({ grupo, membroDe, eu, mudar }) {
  const [janela, setJanela] = useState(null)
  const respostas = vivos(grupo.respostas ?? []).sort(
    (a, b) => a.alteradoEm - b.alteradoEm,
  )
  const respostasDe = (id) =>
    respostas.filter((resposta) => resposta.recado === id)
  const recados = vivos(grupo.recados).sort(
    (a, b) => b.fixado - a.fixado || b.alteradoEm - a.alteradoEm,
  )
  const abrir = (tipo, recado) => () => setJanela({ tipo, recado })

  // Fecha o recado aberto (e faz algo antes, como salvar)
  function fecharRecado(depois) {
    depois?.()
    setJanela(null)
  }

  return (
    <div className="comu-recados-area">
      {!janela && (
        <>
          <div className="comu-titulo-com-acoes">
            <p className="comu-nota">
              Avisos e combinados para todo o grupo ver. Os fixados ficam no
              começo.
            </p>
            <button
              type="button"
              className="comu-icone-acao"
              aria-label="Novo recado"
              title="Novo recado"
              onClick={abrir('novo', null)}
            >
              <span aria-hidden="true">＋</span>
            </button>
          </div>

          {recados.length ? (
            <ul className="comu-mini-lista comu-mural">
              {recados.map((recado) => {
                const autor = membroDe(recado.autor)

                return (
                  <li
                    key={recado.id}
                    className={`comu-mini comu-recado-mini materia-cor-${autor?.cor ?? 'amarelo'}${
                      recado.fixado ? ' fixado' : ''
                    }`}
                  >
                    {recado.fixado && (
                      <span className="comu-alfinete" aria-label="Fixado">
                        📌
                      </span>
                    )}
                    <button
                      type="button"
                      className="comu-recado-abrir"
                      title="Abrir e editar recado"
                      onClick={abrir('editar', recado)}
                    >
                      <span className="comu-mini-titulo">{recado.texto}</span>
                    </button>
                    <span className="comu-mini-pe">
                      <small>
                        {autor?.nome ?? 'Alguém'} ·{' '}
                        {dataCurta(recado.alteradoEm)}
                      </small>
                      {recado.enquete && (
                        <span className="comu-respostas-conta" title="Enquete">
                          📊{' '}
                          {
                            vivos(grupo.votos ?? []).filter(
                              (voto) =>
                                voto.recado === recado.id && voto.opcoes.length,
                            ).length
                          }
                        </span>
                      )}
                      {respostasDe(recado.id).length > 0 && (
                        <span
                          className="comu-respostas-conta"
                          title="Respostas"
                          aria-label={`${respostasDe(recado.id).length} respostas`}
                        >
                          💬 {respostasDe(recado.id).length}
                        </span>
                      )}
                    </span>
                    <span className="comu-mini-acoes">
                      <button
                        type="button"
                        aria-label={
                          recado.fixado ? 'Desafixar recado' : 'Fixar no começo'
                        }
                        title={recado.fixado ? 'Desafixar' : 'Fixar no começo'}
                        onClick={() =>
                          mudar((atual) =>
                            guardarItem(atual, 'recados', {
                              ...recado,
                              fixado: !recado.fixado,
                            }),
                          )
                        }
                      >
                        📌
                      </button>
                      {/* Enquete: só quem criou apaga */}
                      {(!recado.enquete || recado.autor === eu) && (
                        <button
                          type="button"
                          aria-label="Apagar recado"
                          title="Apagar"
                          onClick={() =>
                            mudar((atual) =>
                              apagarItem(atual, 'recados', recado.id),
                            )
                          }
                        >
                          <Icone nome="lixo" tamanho={12} />
                        </button>
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="comu-nota">Nenhum recado no mural ainda.</p>
          )}
        </>
      )}

      {janela && (
        <div className="comu-recado-aberto">
          <button
            type="button"
            className="comu-link comu-voltar-mural"
            onClick={() => setJanela(null)}
          >
            ← Mural de recados
          </button>
          {((fechar) => (
            <>
              {/* Enquete de outra pessoa: só ler, votar e responder (quem
                  criou é quem muda as opções) */}
              {janela.recado?.enquete && janela.recado.autor !== eu ? (
                <div className="comu-form">
                  <h2>Recado</h2>
                  <small className="comu-nota">
                    {membroDe(janela.recado.autor)?.nome ?? 'Alguém'} ·{' '}
                    {dataCurta(janela.recado.alteradoEm)} às{' '}
                    {hora(janela.recado.alteradoEm)}
                  </small>
                  <p className="comu-recado-texto">{janela.recado.texto}</p>
                  <p className="comu-nota">
                    Só {membroDe(janela.recado.autor)?.nome ?? 'quem criou'}{' '}
                    muda esta enquete. Você pode votar e responder.
                  </p>
                </div>
              ) : (
                <EditarRecado
                  recado={janela.recado}
                  horarios={opcoesDeHorario(grupo)}
                  autor={
                    janela.recado
                      ? `${membroDe(janela.recado.autor)?.nome ?? 'Alguém'} · ${dataCurta(janela.recado.alteradoEm)} às ${hora(janela.recado.alteradoEm)}`
                      : null
                  }
                  aoCancelar={() => fechar()}
                  aoApagar={
                    janela.recado
                      ? () =>
                          fechar(() =>
                            mudar((atual) =>
                              apagarItem(atual, 'recados', janela.recado.id),
                            ),
                          )
                      : null
                  }
                  aoPregar={(texto, fixado, enquete) =>
                    fechar(() =>
                      mudar((atual) =>
                        guardarItem(
                          atual,
                          'recados',
                          janela.recado
                            ? { ...janela.recado, texto, fixado, enquete }
                            : {
                                id: novoId(),
                                texto,
                                autor: eu,
                                fixado,
                                enquete,
                              },
                        ),
                      ),
                    )
                  }
                />
              )}
              {janela.recado?.enquete && (
                <VotarNaEnquete
                  // O recado atualizado (os votos chegam enquanto está aberto)
                  recado={
                    vivos(grupo.recados).find(
                      (outro) => outro.id === janela.recado.id,
                    ) ?? janela.recado
                  }
                  votos={grupo.votos ?? []}
                  eu={eu}
                  membros={grupo.membros}
                  membroDe={membroDe}
                  aoVotar={(voto) =>
                    mudar((atual) => guardarItem(atual, 'votos', voto))
                  }
                />
              )}
              {janela.recado && (
                <RespostasDoRecado
                  respostas={respostasDe(janela.recado.id)}
                  membroDe={membroDe}
                  eu={eu}
                  aoResponder={(texto) =>
                    mudar((atual) =>
                      guardarItem(atual, 'respostas', {
                        id: novoId(),
                        recado: janela.recado.id,
                        texto,
                        autor: eu,
                      }),
                    )
                  }
                  aoApagar={(id) =>
                    mudar((atual) => apagarItem(atual, 'respostas', id))
                  }
                />
              )}
            </>
          ))(fecharRecado)}
        </div>
      )}
    </div>
  )
}

/** A conversa de um recado: as respostas e o campo de responder. */
function RespostasDoRecado({ respostas, membroDe, eu, aoResponder, aoApagar }) {
  const [texto, setTexto] = useState('')

  return (
    <section className="comu-respostas" aria-label="Respostas">
      <h3>
        Respostas{respostas.length > 0 && <span> {respostas.length}</span>}
      </h3>
      {respostas.length ? (
        <ol>
          {respostas.map((resposta) => {
            const autor = membroDe(resposta.autor)

            return (
              <li
                key={resposta.id}
                className={`materia-cor-${autor?.cor ?? 'cinza'}${
                  resposta.autor === eu ? ' minha' : ''
                }`}
              >
                <span className="comu-resposta-topo">
                  <strong>{autor?.nome ?? 'Alguém'}</strong>
                  <small>
                    {dataCurta(resposta.alteradoEm)} às{' '}
                    {hora(resposta.alteradoEm)}
                  </small>
                  {resposta.autor === eu && (
                    <button
                      type="button"
                      aria-label="Apagar resposta"
                      title="Apagar"
                      onClick={() => aoApagar(resposta.id)}
                    >
                      ×
                    </button>
                  )}
                </span>
                <p>{resposta.texto}</p>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="comu-nota">Ninguém respondeu ainda.</p>
      )}
      <form
        className="comu-responder"
        onSubmit={(evento) => {
          evento.preventDefault()
          if (!texto.trim()) return
          aoResponder(texto.trim())
          setTexto('')
        }}
      >
        <input
          type="text"
          value={texto}
          maxLength={500}
          placeholder="Responder a este recado"
          aria-label="Resposta"
          onChange={(evento) => setTexto(evento.target.value)}
        />
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={!texto.trim()}
        >
          Responder
        </button>
      </form>
    </section>
  )
}

/** A janelinha de recado: novo, ou um do mural para ler e editar. */
function EditarRecado({
  recado,
  autor,
  horarios = [],
  aoPregar,
  aoCancelar,
  aoApagar,
}) {
  const [texto, setTexto] = useState(recado?.texto ?? '')
  const [fixado, setFixado] = useState(Boolean(recado?.fixado))
  const [enquete, setEnquete] = useState(recado?.enquete ?? null)
  const incompleta = enqueteIncompleta(enquete)

  return (
    <form
      className="comu-form"
      onSubmit={(evento) => {
        evento.preventDefault()
        if (texto.trim() && !incompleta) {
          aoPregar(texto.trim(), fixado, enqueteParaSalvar(enquete))
        }
      }}
    >
      <h2>{recado ? 'Recado' : 'Novo recado'}</h2>
      {autor && <small className="comu-nota">{autor}</small>}
      <label>
        Recado
        <textarea
          value={texto}
          maxLength={500}
          rows={5}
          autoFocus={!recado}
          placeholder="Ex.: reunião quinta às 14h na biblioteca"
          onChange={(evento) => setTexto(evento.target.value)}
        />
      </label>
      <label className="comu-marcar">
        <input
          type="checkbox"
          checked={fixado}
          onChange={(evento) => setFixado(evento.target.checked)}
        />
        Fixar no começo do mural
      </label>
      <EditarEnquete
        enquete={enquete}
        aoMudar={setEnquete}
        horarios={horarios}
      />
      {incompleta && <p className="comu-nota">Escreva pelo menos 2 opções.</p>}
      <div className="comu-form-botoes">
        {aoApagar && (
          <button
            type="button"
            className="comu-link comu-perigo comu-secao-apagar"
            onClick={aoApagar}
          >
            Apagar
          </button>
        )}
        <button type="button" className="comu-botao" onClick={aoCancelar}>
          Cancelar
        </button>
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={!texto.trim() || incompleta}
        >
          {recado ? 'Salvar' : 'Pregar no mural'}
        </button>
      </div>
    </form>
  )
}

/**
 * Backlog do grupo: o combinado do trabalho, em seções (o que é o projeto,
 * como o grupo se organiza, regras…). Qualquer membro escreve e edita.
 */
function Backlog({ grupo, membroDe, eu, mudar }) {
  const [editando, setEditando] = useState(null)
  const { secoes, apagadasDoModelo } = secoesDoBacklog(grupo.secoes)
  const lideres = lideresDo(grupo)
  const podeEditar = lideres.includes(eu)
  const proximaOrdem =
    Math.max(6, ...grupo.secoes.map((secao) => secao.ordem)) + 1

  function salvar(secao) {
    const guardada = { ...secao, autor: eu }

    delete guardada.modelo
    mudar((atual) => guardarItem(atual, 'secoes', guardada))
    setEditando(null)
  }

  // Apagar: as do modelo ficam marcadas como apagadas, para não voltarem
  function apagar(secao) {
    mudar((atual) =>
      secao.modelo
        ? guardarItem(atual, 'secoes', {
            id: secao.id,
            titulo: secao.titulo,
            texto: '',
            ordem: secao.ordem,
            autor: eu,
            apagado: true,
          })
        : apagarItem(atual, 'secoes', secao.id),
    )
    setEditando(null)
  }

  return (
    <div className="comu-backlog">
      <p className="comu-nota">
        {podeEditar
          ? 'O combinado do trabalho, num lugar só. Já vem com um modelo enxuto: troque os “…” pelo que vale para o grupo, mude os títulos, apague o que não servir ou crie outras seções. Só os líderes editam o Backlog.'
          : `O combinado do trabalho, num lugar só. Quem edita o Backlog: ${lideres
              .map((id) => membroDe(id)?.nome ?? '?')
              .join(', ')} (líder${lideres.length > 1 ? 'es' : ''}).`}
      </p>

      <ResumoDoProjeto
        grupo={grupo}
        podeEditar={podeEditar}
        eu={eu}
        mudar={mudar}
      />
      <FilaDoBacklog
        grupo={grupo}
        eu={eu}
        mudar={mudar}
        podeEditar={podeEditar}
      />
      {/* Lado a lado quando cabe; se o organograma for largo, o mapa desce */}
      <div className="comu-backlog-topo">
        <Organograma grupo={grupo} eu={eu} mudar={mudar} />
        <DisponibilidadeDoGrupo grupo={grupo} />
      </div>

      {secoes.map((secao) =>
        editando === secao.id ? (
          <EditarSecao
            key={secao.id}
            secao={secao}
            aoSalvar={salvar}
            aoCancelar={() => setEditando(null)}
            aoApagar={() => apagar(secao)}
          />
        ) : (
          <article
            key={secao.id}
            className={`comu-secao${secao.modelo ? ' modelo' : ''}`}
          >
            <header>
              <h3>
                {secao.titulo || 'Sem título'}
                {secao.modelo && (
                  <span className="comu-selo-modelo">modelo</span>
                )}
              </h3>
              {podeEditar && (
                <button
                  type="button"
                  className="comu-link"
                  onClick={() => setEditando(secao.id)}
                >
                  Editar
                </button>
              )}
            </header>
            {secao.texto ? (
              <p>{secao.texto}</p>
            ) : (
              <p className="comu-nota">Nada escrito ainda.</p>
            )}
            <small className="comu-nota">
              {secao.modelo
                ? podeEditar
                  ? 'Do modelo. Edite para o seu grupo ou apague se não precisar.'
                  : 'Do modelo (os líderes ainda não mudaram).'
                : `Editado por ${membroDe(secao.autor)?.nome ?? 'alguém'} · ${dataCurta(secao.alteradoEm)} às ${hora(secao.alteradoEm)}`}
            </small>
          </article>
        ),
      )}

      {!podeEditar ? null : editando === 'nova' ? (
        <EditarSecao
          secao={{ id: novoId(), titulo: '', texto: '', ordem: proximaOrdem }}
          aoSalvar={salvar}
          aoCancelar={() => setEditando(null)}
        />
      ) : (
        <div className="comu-secao-novas">
          {apagadasDoModelo.map((padrao) => (
            <button
              key={padrao.id}
              type="button"
              className="comu-secao-sugerida"
              onClick={() => {
                mudar((atual) =>
                  guardarItem(atual, 'secoes', {
                    id: padrao.id,
                    titulo: padrao.titulo,
                    texto: padrao.texto,
                    ordem: padrao.ordem,
                    autor: eu,
                  }),
                )
                setEditando(padrao.id)
              }}
            >
              <strong>＋ {padrao.titulo}</strong>
              <small>Volta a seção do modelo.</small>
            </button>
          ))}
          <button
            type="button"
            className="comu-secao-sugerida"
            onClick={() => setEditando('nova')}
          >
            <strong>＋ Outra seção</strong>
            <small>Com o título que o grupo quiser.</small>
          </button>
        </div>
      )}
    </div>
  )
}

/** Uma seção do Backlog sendo escrita. */
function EditarSecao({ secao, aoSalvar, aoCancelar, aoApagar }) {
  const [titulo, setTitulo] = useState(secao.titulo)
  const [texto, setTexto] = useState(secao.texto)

  return (
    <form
      className="comu-form comu-secao comu-secao-editando"
      onSubmit={(evento) => {
        evento.preventDefault()
        if (!titulo.trim()) return
        aoSalvar({ ...secao, titulo: titulo.trim(), texto: texto.trim() })
      }}
    >
      <label>
        Título
        <input
          type="text"
          value={titulo}
          maxLength={80}
          autoFocus={!secao.titulo}
          placeholder="Ex.: Entregáveis"
          onChange={(evento) => setTitulo(evento.target.value)}
        />
      </label>
      <label>
        Texto
        <textarea
          value={texto}
          maxLength={4000}
          rows={6}
          autoFocus={Boolean(secao.titulo)}
          placeholder="Escreva aqui. Dá para usar uma linha por item."
          onChange={(evento) => setTexto(evento.target.value)}
        />
      </label>
      <div className="comu-form-botoes">
        {aoApagar && (
          <button
            type="button"
            className="comu-link comu-perigo comu-secao-apagar"
            onClick={aoApagar}
          >
            Apagar seção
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
          Salvar
        </button>
      </div>
    </form>
  )
}

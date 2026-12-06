import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useDados } from '../../dados/useDados'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import { sincronizacaoLigada } from '../../sync/cofre'
import '../../shared/cores.css'
import '../../shared/secao.css'
import {
  COLUNAS,
  apagarItem,
  guardarItem,
  lerCodigo,
  mandarMensagem,
  novoId,
  vivos,
} from './grupo'
import {
  alterarGrupo,
  criarNovoGrupo,
  entrarComCodigo,
  ligarMateria,
  sairDoGrupo,
  souDono,
  useGrupoAoVivo,
  useMeusGrupos,
} from './meusGrupos'
import './ComunidadePage.css'

const ABAS = [
  { id: 'quadro', nome: 'Quadro' },
  { id: 'prazos', nome: 'Prazos' },
  { id: 'recados', nome: 'Recados' },
  { id: 'chat', nome: 'Chat' },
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
  const grupos = useMeusGrupos()
  const { todos } = useDados()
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
        e converse com a turma.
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
            <div className="comu-titulo-com-acoes">
              <h2 id="comu-grupos-titulo">Meus grupos</h2>
              <button
                type="button"
                className="comu-icone-acao"
                aria-label="Criar grupo"
                title="Criar grupo"
                onClick={abrir('criar')}
              >
                <span aria-hidden="true">＋</span>
              </button>
              <button
                type="button"
                className="comu-icone-acao"
                aria-label="Entrar com código"
                title="Entrar com código"
                onClick={abrir('entrar')}
              >
                <span aria-hidden="true">🔑</span>
              </button>
            </div>
            {!grupos.length && (
              <p className="comu-nota">
                Você ainda não está em nenhum grupo. Crie um com o ＋ para o
                próximo trabalho e mande o código para a turma, ou entre com o
                🔑 e o código que um colega mandou.
              </p>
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
                  const proximo = vivos(item.grupo.prazos)
                    .filter((prazo) => new Date(prazo.data) >= agora)
                    .sort((a, b) => a.data.localeCompare(b.data))[0]

                  return (
                    <li key={item.codigo}>
                      <Link
                        to={`/comunidade/${item.codigo}`}
                        className={`comu-cartao-grupo${materia ? ` comu-cartao-ligado materia-cor-${materia.cor}` : ''}`}
                      >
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
                            📅 {proximo.titulo} · {dataCurta(proximo.data)}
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
                  nomeSugerido={grupos.at(-1)?.meuNome ?? ''}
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
                {COLUNAS.map((coluna, indice) => {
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
                                  indice={indice}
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
function MiniPostIt({ cartao, cor, indice, agora }) {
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
  const urgente = vence === 'atrasada' || vence === 'hoje'

  return (
    <li
      className={`comu-mini materia-cor-${cor}${urgente ? ' urgente' : ''}`}
      title={`${cartao.titulo}${vence ? ` · ${vence}` : ''}`}
    >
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
        {indice > 0 && (
          <button
            type="button"
            aria-label={`Voltar ${cartao.titulo} para ${COLUNAS[indice - 1].nome}`}
            onClick={() => mover(COLUNAS[indice - 1].id)}
          >
            ←
          </button>
        )}
        {indice < COLUNAS.length - 1 && (
          <button
            type="button"
            aria-label={`Passar ${cartao.titulo} para ${COLUNAS[indice + 1].nome}`}
            onClick={() => mover(COLUNAS[indice + 1].id)}
          >
            →
          </button>
        )}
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
  const [aba, setAba] = useState('quadro')
  const [copiado, setCopiado] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const membros = grupo.membros.filter((membro) => !membro.saiu)
  const membroDe = (id) => grupo.membros.find((membro) => membro.id === id)
  const mudar = (mudanca) => alterarGrupo(codigo, mudanca)
  const navegar = useNavigate()

  useGrupoAoVivo(codigo)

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
      <header className="comu-grupo-topo">
        <div>
          <h1 id="comu-grupo-titulo" className="titulo-pagina">
            {grupo.nome || 'Grupo'}
          </h1>
          {souDono(item) ? (
            <p className="comu-codigo">
              Código de entrada: <code>{codigoFormatado}</code>
              <button type="button" className="comu-link" onClick={copiar}>
                {copiado ? 'Copiado!' : 'Copiar'}
              </button>
            </p>
          ) : (
            <p className="comu-codigo">
              Para chamar mais alguém, peça o código a quem criou o grupo.
            </p>
          )}
        </div>
        <div className="comu-grupo-lado">
          <label className="comu-grupo-materia">
            Matéria
            <EscolherMateria
              materias={materiasParaLigar(todos.materias, item.materiaId)}
              valor={item.materiaId}
              aoMudar={(id) => ligarMateria(codigo, id)}
            />
          </label>
          <p className="comu-situacao" role="status">
            {situacao.erro
              ? `⚠ ${situacao.erro}`
              : situacao.ocupado
                ? 'Atualizando…'
                : situacao.em
                  ? `Atualizado às ${hora(situacao.em)}`
                  : ''}
          </p>
        </div>
      </header>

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
        {aba === 'prazos' && (
          <Prazos
            grupo={grupo}
            membroDe={membroDe}
            eu={membroId}
            mudar={mudar}
          />
        )}
        {aba === 'recados' && (
          <Recados
            grupo={grupo}
            membroDe={membroDe}
            eu={membroId}
            mudar={mudar}
          />
        )}
        {aba === 'chat' && (
          <Chat grupo={grupo} membroDe={membroDe} eu={membroId} mudar={mudar} />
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

/** Quadro de post-its do grupo: A fazer, Fazendo e Feito. */
function Quadro({ grupo, membros, membroDe, eu, mudar }) {
  const [nova, setNova] = useState(null)
  const [alvo, setAlvo] = useState(null)
  const cartoes = vivos(grupo.cartoes)

  function mover(cartao, coluna) {
    mudar((atual) => guardarItem(atual, 'cartoes', { ...cartao, coluna }))
  }

  return (
    <>
      <div className="comu-quadro">
        {COLUNAS.map((coluna, indice) => {
          const daColuna = cartoes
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
                {coluna.id === 'afazer' && (
                  <button
                    type="button"
                    className="comu-icone-acao comu-icone-pequeno"
                    aria-label="Nova tarefa"
                    title="Nova tarefa"
                    onClick={(evento) =>
                      setNova(evento.currentTarget.getBoundingClientRect())
                    }
                  >
                    <span aria-hidden="true">＋</span>
                  </button>
                )}
              </h3>
              <ul className="comu-mini-lista">
                {daColuna.map((cartao) => {
                  const cor = membroDe(cartao.responsaveis[0])?.cor ?? 'amarelo'
                  const vence =
                    cartao.prazo && coluna.id !== 'feito'
                      ? quandoVence(cartao.prazo)
                      : null
                  const urgente = vence === 'atrasada' || vence === 'hoje'

                  return (
                    <li
                      key={cartao.id}
                      className={`comu-mini comu-mini-grande materia-cor-${cor}${
                        cartao.responsaveis.includes(eu) ? ' meu' : ''
                      }${urgente ? ' urgente' : ''}`}
                      title={cartao.titulo}
                      draggable
                      onDragStart={(evento) =>
                        evento.dataTransfer.setData('text/plain', cartao.id)
                      }
                    >
                      <span className="comu-mini-titulo">{cartao.titulo}</span>
                      <span className="comu-mini-pe">
                        <Avatares
                          ids={cartao.responsaveis}
                          membroDe={membroDe}
                        />
                        {cartao.prazo && (
                          <span className="comu-mini-data">
                            {new Date(cartao.prazo).toLocaleDateString(
                              'pt-BR',
                              { day: '2-digit', month: '2-digit' },
                            )}
                          </span>
                        )}
                      </span>
                      <span className="comu-mini-acoes">
                        {indice > 0 && (
                          <button
                            type="button"
                            aria-label={`Voltar ${cartao.titulo} para ${COLUNAS[indice - 1].nome}`}
                            onClick={() =>
                              mover(cartao, COLUNAS[indice - 1].id)
                            }
                          >
                            ←
                          </button>
                        )}
                        {indice < COLUNAS.length - 1 && (
                          <button
                            type="button"
                            aria-label={`Passar ${cartao.titulo} para ${COLUNAS[indice + 1].nome}`}
                            onClick={() =>
                              mover(cartao, COLUNAS[indice + 1].id)
                            }
                          >
                            →
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Apagar ${cartao.titulo}`}
                          onClick={() =>
                            mudar((atual) =>
                              apagarItem(atual, 'cartoes', cartao.id),
                            )
                          }
                        >
                          ×
                        </button>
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

      {nova && (
        <JanelaNaPagina
          origem={nova}
          largura={380}
          rotulo="Nova tarefa"
          className="comu-janela"
          aoFechar={() => setNova(null)}
        >
          {(fechar) => (
            <NovaTarefa
              membros={membros}
              eu={eu}
              aoCancelar={() => fechar()}
              aoAdicionar={(cartao) =>
                fechar(() =>
                  mudar((atual) =>
                    guardarItem(atual, 'cartoes', {
                      id: novoId(),
                      coluna: 'afazer',
                      autor: eu,
                      ...cartao,
                    }),
                  ),
                )
              }
            />
          )}
        </JanelaNaPagina>
      )}
    </>
  )
}

/** A janelinha de nova tarefa do quadro: o que é, até quando e quem faz. */
function NovaTarefa({ membros, eu, aoAdicionar, aoCancelar }) {
  const [titulo, setTitulo] = useState('')
  const [responsaveis, setResponsaveis] = useState([eu])
  const [prazo, setPrazo] = useState('')

  function alternarResponsavel(id) {
    setResponsaveis((atuais) =>
      atuais.includes(id)
        ? atuais.filter((outro) => outro !== id)
        : [...atuais, id],
    )
  }

  return (
    <form
      className="comu-form"
      onSubmit={(evento) => {
        evento.preventDefault()
        if (!titulo.trim()) return
        aoAdicionar({
          titulo: titulo.trim(),
          responsaveis,
          prazo: prazo ? `${prazo}T23:59:00` : '',
        })
      }}
    >
      <h2>Nova tarefa</h2>
      <label>
        Tarefa
        <input
          type="text"
          value={titulo}
          maxLength={120}
          autoFocus
          placeholder="Ex.: fazer os slides"
          onChange={(evento) => setTitulo(evento.target.value)}
        />
      </label>
      <label>
        Prazo (opcional)
        <input
          type="date"
          value={prazo}
          onChange={(evento) => setPrazo(evento.target.value)}
        />
      </label>
      <fieldset className="comu-quem">
        <legend>Quem faz</legend>
        {membros.map((membro) => (
          <label key={membro.id} className={`materia-cor-${membro.cor}`}>
            <input
              type="checkbox"
              checked={responsaveis.includes(membro.id)}
              onChange={() => alternarResponsavel(membro.id)}
            />
            {membro.nome}
          </label>
        ))}
      </fieldset>
      <div className="comu-form-botoes">
        <button type="button" className="comu-botao" onClick={aoCancelar}>
          Cancelar
        </button>
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={!titulo.trim()}
        >
          Adicionar
        </button>
      </div>
    </form>
  )
}

/** Prazos combinados: entram na Agenda de cada membro. */
function Prazos({ grupo, membroDe, eu, mudar }) {
  const [titulo, setTitulo] = useState('')
  const [data, setData] = useState('')
  const [horario, setHorario] = useState('23:59')
  const prazos = vivos(grupo.prazos).sort((a, b) =>
    a.data.localeCompare(b.data),
  )
  const agora = new Date()

  function adicionar(evento) {
    evento.preventDefault()
    if (!titulo.trim() || !data) return
    mudar((atual) =>
      guardarItem(atual, 'prazos', {
        id: novoId(),
        titulo: titulo.trim(),
        data: `${data}T${horario || '23:59'}:00`,
        autor: eu,
      }),
    )
    setTitulo('')
    setData('')
  }

  return (
    <>
      <form className="comu-form comu-form-linha" onSubmit={adicionar}>
        <input
          type="text"
          value={titulo}
          maxLength={120}
          placeholder="Ex.: Entrega final, reunião, apresentação"
          aria-label="O que é"
          onChange={(evento) => setTitulo(evento.target.value)}
        />
        <input
          type="date"
          value={data}
          aria-label="Data"
          onChange={(evento) => setData(evento.target.value)}
        />
        <input
          type="time"
          value={horario}
          aria-label="Hora"
          onChange={(evento) => setHorario(evento.target.value)}
        />
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={!titulo.trim() || !data}
        >
          Adicionar
        </button>
      </form>
      <p className="comu-nota">
        Os prazos do grupo aparecem na Agenda de todo mundo, com 👥.
      </p>
      {prazos.length ? (
        <ul className="comu-prazos">
          {prazos.map((prazo) => {
            const passou = new Date(prazo.data) < agora

            return (
              <li key={prazo.id} className={passou ? 'passou' : ''}>
                <span className="comu-prazo-data">
                  {dataCurta(prazo.data)}
                  <small>{hora(prazo.data)}</small>
                </span>
                <span>
                  <strong>{prazo.titulo}</strong>
                  <small>por {membroDe(prazo.autor)?.nome ?? 'alguém'}</small>
                </span>
                <button
                  type="button"
                  className="comu-link"
                  aria-label={`Apagar ${prazo.titulo}`}
                  onClick={() =>
                    mudar((atual) => apagarItem(atual, 'prazos', prazo.id))
                  }
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="comu-nota">Nenhum prazo combinado ainda.</p>
      )}
    </>
  )
}

/** Mural de recados: avisos que ficam à vista (os fixados primeiro). */
function Recados({ grupo, membroDe, eu, mudar }) {
  const [texto, setTexto] = useState('')
  const recados = vivos(grupo.recados).sort(
    (a, b) => b.fixado - a.fixado || b.alteradoEm - a.alteradoEm,
  )

  function adicionar(evento) {
    evento.preventDefault()
    if (!texto.trim()) return
    mudar((atual) =>
      guardarItem(atual, 'recados', {
        id: novoId(),
        texto: texto.trim(),
        autor: eu,
        fixado: false,
      }),
    )
    setTexto('')
  }

  return (
    <>
      <form className="comu-form comu-form-linha" onSubmit={adicionar}>
        <textarea
          value={texto}
          maxLength={500}
          rows={2}
          placeholder="Deixe um recado para o grupo"
          aria-label="Recado"
          onChange={(evento) => setTexto(evento.target.value)}
        />
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={!texto.trim()}
        >
          Pregar no mural
        </button>
      </form>
      {recados.length ? (
        <ul className="comu-recados">
          {recados.map((recado) => {
            const autor = membroDe(recado.autor)

            return (
              <li
                key={recado.id}
                className={`comu-recado materia-cor-${autor?.cor ?? 'amarelo'}${
                  recado.fixado ? ' fixado' : ''
                }`}
              >
                {recado.fixado && (
                  <span className="comu-alfinete" aria-label="Fixado">
                    📌
                  </span>
                )}
                <p>{recado.texto}</p>
                <span className="comu-postit-rodape">
                  <small>
                    {autor?.nome ?? 'Alguém'} · {dataCurta(recado.alteradoEm)}
                  </small>
                  <span className="comu-postit-acoes">
                    <button
                      type="button"
                      aria-label={recado.fixado ? 'Desafixar' : 'Fixar no alto'}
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
                    <button
                      type="button"
                      aria-label="Apagar recado"
                      onClick={() =>
                        mudar((atual) =>
                          apagarItem(atual, 'recados', recado.id),
                        )
                      }
                    >
                      ×
                    </button>
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="comu-nota">Nenhum recado no mural.</p>
      )}
    </>
  )
}

/** Chat do grupo: as últimas mensagens, a mais nova embaixo. */
function Chat({ grupo, membroDe, eu, mudar }) {
  const [texto, setTexto] = useState('')
  const fim = useRef(null)
  const mensagens = [...grupo.mensagens].sort((a, b) => a.em - b.em)
  const ultima = mensagens.at(-1)?.id

  useEffect(() => {
    fim.current?.scrollIntoView?.({ block: 'nearest' })
  }, [ultima])

  function enviar(evento) {
    evento.preventDefault()
    if (!texto.trim()) return
    mudar((atual) => mandarMensagem(atual, eu, texto))
    setTexto('')
  }

  return (
    <div className="comu-chat">
      <ol className="comu-mensagens" aria-label="Mensagens" aria-live="polite">
        {mensagens.length === 0 && (
          <li className="comu-nota">Nenhuma mensagem ainda. Diga oi! 👋</li>
        )}
        {mensagens.map((mensagem, indice) => {
          const autor = membroDe(mensagem.autor)
          const minha = mensagem.autor === eu
          const seguida = mensagens[indice - 1]?.autor === mensagem.autor

          return (
            <li
              key={mensagem.id}
              className={`comu-mensagem materia-cor-${autor?.cor ?? 'cinza'}${
                minha ? ' minha' : ''
              }${seguida ? ' seguida' : ''}`}
            >
              {!minha && !seguida && (
                <span className="comu-mensagem-autor">
                  {autor?.nome ?? 'Alguém'}
                </span>
              )}
              <p>{mensagem.texto}</p>
              <time>{hora(mensagem.em)}</time>
            </li>
          )
        })}
        <li ref={fim} aria-hidden="true" />
      </ol>
      <form className="comu-chat-form" onSubmit={enviar}>
        <input
          type="text"
          value={texto}
          maxLength={1000}
          placeholder="Escreva uma mensagem"
          aria-label="Mensagem"
          onChange={(evento) => setTexto(evento.target.value)}
        />
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={!texto.trim()}
        >
          Enviar
        </button>
      </form>
      <p className="comu-nota">
        As mensagens chegam a cada poucos segundos enquanto o grupo está aberto.
      </p>
    </div>
  )
}

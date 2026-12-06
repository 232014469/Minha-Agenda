import { useEffect, useRef, useState } from 'react'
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
  sairDoGrupo,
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

/**
 * Comunidade: grupos para trabalhos em grupo. Quem cria recebe um código de
 * entrada e manda para os colegas; cada um entra com o código no próprio My
 * Study. No grupo: quadro de post-its com responsáveis, prazos (que vão para
 * a Agenda de todos), recados e chat. Tudo criptografado com o código.
 */
export default function ComunidadePage() {
  const grupos = useMeusGrupos()
  const [aberto, setAberto] = useState(null)
  const atual =
    grupos.find((item) => item.codigo === aberto) ?? grupos[0] ?? null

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
        <div className="comu-grade">
          <aside className="comu-lateral">
            <section className="secao-caixa comu-caixa">
              <h2>Meus grupos</h2>
              {grupos.length ? (
                <ul className="comu-grupos">
                  {grupos.map((item) => (
                    <li key={item.codigo}>
                      <button
                        type="button"
                        aria-current={item === atual ? 'true' : undefined}
                        onClick={() => setAberto(item.codigo)}
                      >
                        <strong>{item.grupo.nome || 'Grupo'}</strong>
                        <small>
                          {
                            vivos(item.grupo.membros).filter(
                              (membro) => !membro.saiu,
                            ).length
                          }{' '}
                          membros
                        </small>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="comu-nota">
                  Você ainda não está em nenhum grupo. Crie um ou entre com o
                  código que um colega mandou.
                </p>
              )}
            </section>
            <NovoGrupo
              nomeSugerido={grupos.at(-1)?.meuNome ?? ''}
              aoEntrar={setAberto}
            />
          </aside>

          {atual ? (
            <Grupo key={atual.codigo} item={atual} />
          ) : (
            <section className="secao-caixa comu-caixa comu-vazio">
              <span aria-hidden="true">👥</span>
              <p>
                Crie um grupo para o próximo trabalho e mande o código para a
                turma.
              </p>
            </section>
          )}
        </div>
      )}
    </div>
  )
}

/** Criar um grupo ou entrar com um código. */
function NovoGrupo({ nomeSugerido, aoEntrar }) {
  const [modo, setModo] = useState('criar')
  const [nomeDoGrupo, setNomeDoGrupo] = useState('')
  const [codigo, setCodigo] = useState('')
  const [meuNome, setMeuNome] = useState(nomeSugerido)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState(null)

  async function enviar(evento) {
    evento.preventDefault()
    if (!meuNome.trim()) return
    setOcupado(true)
    setAviso(null)
    try {
      if (modo === 'criar') {
        const novo = await criarNovoGrupo(nomeDoGrupo, meuNome)

        setAviso({
          ok: true,
          texto: `Grupo criado! Mande o código ${novo} para a turma.`,
        })
        aoEntrar(lerCodigo(novo))
        setNomeDoGrupo('')
      } else {
        await entrarComCodigo(codigo, meuNome)
        aoEntrar(lerCodigo(codigo))
        setAviso({ ok: true, texto: 'Você entrou no grupo!' })
        setCodigo('')
      }
    } catch (erro) {
      setAviso({ ok: false, texto: erro.message })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <section className="secao-caixa comu-caixa">
      <div className="comu-abas comu-abas-pequenas" role="tablist">
        {[
          ['criar', 'Criar grupo'],
          ['entrar', 'Entrar com código'],
        ].map(([id, nome]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={modo === id}
            onClick={() => {
              setModo(id)
              setAviso(null)
            }}
          >
            {nome}
          </button>
        ))}
      </div>
      <form className="comu-form" onSubmit={enviar}>
        {modo === 'criar' ? (
          <label>
            Nome do grupo
            <input
              type="text"
              value={nomeDoGrupo}
              maxLength={60}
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
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={
            ocupado ||
            !meuNome.trim() ||
            (modo === 'criar' ? !nomeDoGrupo.trim() : !codigo.trim())
          }
        >
          {ocupado ? 'Um instante…' : modo === 'criar' ? 'Criar' : 'Entrar'}
        </button>
        {aviso && (
          <p
            className={`comu-nota${aviso.ok ? '' : ' comu-erro'}`}
            role={aviso.ok ? 'status' : 'alert'}
          >
            {aviso.texto}
          </p>
        )}
      </form>
    </section>
  )
}

/** Um grupo aberto: cabeçalho com código e membros, e as quatro abas. */
function Grupo({ item }) {
  const { codigo, codigoFormatado, membroId, grupo, situacao } = item
  const [aba, setAba] = useState('quadro')
  const [copiado, setCopiado] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const membros = grupo.membros.filter((membro) => !membro.saiu)
  const membroDe = (id) => grupo.membros.find((membro) => membro.id === id)
  const mudar = (mudanca) => alterarGrupo(codigo, mudanca)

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
      className="secao-caixa comu-caixa comu-grupo"
      aria-labelledby="comu-grupo-titulo"
    >
      <header className="comu-grupo-topo">
        <div>
          <h2 id="comu-grupo-titulo">{grupo.nome || 'Grupo'}</h2>
          <p className="comu-codigo">
            Código de entrada: <code>{codigoFormatado}</code>
            <button type="button" className="comu-link" onClick={copiar}>
              {copiado ? 'Copiado!' : 'Copiar'}
            </button>
          </p>
        </div>
        <p className="comu-situacao" role="status">
          {situacao.erro
            ? `⚠ ${situacao.erro}`
            : situacao.ocupado
              ? 'Atualizando…'
              : situacao.em
                ? `Atualizado às ${hora(situacao.em)}`
                : ''}
        </p>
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
              onClick={() => sairDoGrupo(codigo)}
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
  const [titulo, setTitulo] = useState('')
  const [responsaveis, setResponsaveis] = useState([eu])
  const [prazo, setPrazo] = useState('')
  const [alvo, setAlvo] = useState(null)
  const cartoes = vivos(grupo.cartoes)

  function adicionar(evento) {
    evento.preventDefault()
    if (!titulo.trim()) return
    mudar((atual) =>
      guardarItem(atual, 'cartoes', {
        id: novoId(),
        titulo: titulo.trim(),
        coluna: 'afazer',
        responsaveis,
        prazo: prazo ? `${prazo}T23:59:00` : '',
        autor: eu,
      }),
    )
    setTitulo('')
    setPrazo('')
  }

  function mover(cartao, coluna) {
    mudar((atual) => guardarItem(atual, 'cartoes', { ...cartao, coluna }))
  }

  function alternarResponsavel(id) {
    setResponsaveis((atuais) =>
      atuais.includes(id)
        ? atuais.filter((outro) => outro !== id)
        : [...atuais, id],
    )
  }

  return (
    <>
      <form className="comu-form comu-form-linha" onSubmit={adicionar}>
        <input
          type="text"
          value={titulo}
          maxLength={120}
          placeholder="Nova tarefa do trabalho (ex.: fazer os slides)"
          aria-label="Nova tarefa"
          onChange={(evento) => setTitulo(evento.target.value)}
        />
        <input
          type="date"
          value={prazo}
          aria-label="Prazo (opcional)"
          onChange={(evento) => setPrazo(evento.target.value)}
        />
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={!titulo.trim()}
        >
          Adicionar
        </button>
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
      </form>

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
              <h3>
                {coluna.nome} <span>{daColuna.length}</span>
              </h3>
              <ul>
                {daColuna.map((cartao) => {
                  const cor = membroDe(cartao.responsaveis[0])?.cor ?? 'amarelo'

                  return (
                    <li
                      key={cartao.id}
                      className={`comu-postit materia-cor-${cor}${
                        cartao.responsaveis.includes(eu) ? ' meu' : ''
                      }`}
                      draggable
                      onDragStart={(evento) =>
                        evento.dataTransfer.setData('text/plain', cartao.id)
                      }
                    >
                      <strong>{cartao.titulo}</strong>
                      {cartao.prazo && (
                        <span className="comu-prazo">
                          📅 {dataCurta(cartao.prazo)}
                        </span>
                      )}
                      <span className="comu-postit-rodape">
                        <Avatares
                          ids={cartao.responsaveis}
                          membroDe={membroDe}
                        />
                        <span className="comu-postit-acoes">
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
    </>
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

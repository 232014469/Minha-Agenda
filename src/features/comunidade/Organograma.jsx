import { useState } from 'react'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import { DisponibilidadeIndividual } from './Disponibilidade'
import { FotoDoPerfil } from './FotoDoPerfil'
import { engajamentoDe } from './engajamento'
import { guardarItem, lideresDo, vivos } from './grupo'
import { montarOrganograma, subordinadosDe } from './arvoreDoOrganograma'
import './Organograma.css'

const CARGOS_SUGERIDOS = [
  'Scrum Master',
  'Product Owner',
  'Líder técnico',
  'Desenvolvedor(a)',
  'Designer',
  'Documentação',
  'Testes (QA)',
  'Apresentação',
]

/**
 * Organograma do grupo (no Backlog): quem é quem, com cargo, funções e a
 * quem cada um responde. Clicar numa pessoa abre para editar.
 */
export default function Organograma({ grupo, eu, mudar }) {
  const [janela, setJanela] = useState(null)
  const cargos = grupo.cargos ?? []
  const lideres = lideresDo(grupo)
  const souLider = lideres.includes(eu)
  const nomeDe = (id) =>
    grupo.membros.find((membro) => membro.id === id)?.nome ?? '?'
  const arvore = montarOrganograma(grupo.membros, cargos)
  const membros = grupo.membros.filter((membro) => !membro.saiu)
  // A foto de cada um (quem pôs)
  const fotos = new Map(
    vivos(grupo.fotos ?? []).map((foto) => [foto.id, foto.imagem]),
  )
  const semCargo = membros.every(
    (membro) => !cargos.find((cargo) => cargo.id === membro.id)?.cargo,
  )

  return (
    <section className="org" aria-labelledby="org-titulo">
      <header className="org-topo">
        <h3 id="org-titulo">Organograma do grupo</h3>
        <p className="comu-nota">
          {souLider
            ? semCargo
              ? 'Clique em cada pessoa para dar um cargo, as funções e a quem ela responde, e para ver o engajamento dela.'
              : 'Clique numa pessoa para mudar o cargo, as funções ou a quem responde, e para ver o engajamento dela.'
            : `Clique numa pessoa para ver o perfil. Quem edita o organograma e o Backlog: ${lideres.map(nomeDe).join(', ')} (líder${lideres.length > 1 ? 'es' : ''}).`}
        </p>
      </header>

      <div className="org-palco">
        <span className="org-enfeite org-enfeite-1" aria-hidden="true" />
        <span className="org-enfeite org-enfeite-2" aria-hidden="true" />
        <span className="org-enfeite org-enfeite-3" aria-hidden="true" />
        <ul className="org-arvore org-raiz">
          {arvore.map((no) => (
            <NoDoOrganograma
              key={no.membro.id}
              no={no}
              nivel={0}
              lideres={lideres}
              fotos={fotos}
              aoAbrir={(no, origem) => setJanela({ no, origem })}
            />
          ))}
        </ul>
      </div>

      {janela && (
        <JanelaNaPagina
          origem={janela.origem}
          largura={440}
          rotulo={janela.no.membro.nome}
          className="comu-janela"
          aoFechar={() => setJanela(null)}
        >
          {(fechar) => (
            <>
              <h2 className="org-janela-nome">{janela.no.membro.nome}</h2>
              {lideres.includes(janela.no.membro.id) && (
                <p className="org-janela-lider">★ Líder do grupo</p>
              )}
              {/* Cada um põe só a própria foto */}
              {janela.no.membro.id === eu && (
                <FotoDoPerfil
                  foto={fotos.get(eu)}
                  aoSalvar={(imagem) =>
                    mudar((atual) =>
                      guardarItem(atual, 'fotos', { id: eu, imagem }),
                    )
                  }
                  aoTirar={() =>
                    mudar((atual) =>
                      guardarItem(atual, 'fotos', { id: eu, apagado: true }),
                    )
                  }
                />
              )}
              {souLider && (
                <EngajamentoDoIntegrante
                  grupo={grupo}
                  membro={janela.no.membro}
                />
              )}
              <DisponibilidadeIndividual
                grupo={grupo}
                membro={janela.no.membro}
              />
              {souLider ? (
                <EditarCargo
                  no={janela.no}
                  lider={lideres.includes(janela.no.membro.id)}
                  ultimoLider={
                    lideres.length === 1 && lideres[0] === janela.no.membro.id
                  }
                  chefes={membros.filter(
                    (membro) =>
                      !subordinadosDe(janela.no.membro.id, vivos(cargos)).has(
                        membro.id,
                      ),
                  )}
                  aoCancelar={() => fechar()}
                  aoSalvar={(dados) =>
                    fechar(() =>
                      mudar((atual) => {
                        let novo = guardarItem(atual, 'cargos', {
                          id: janela.no.membro.id,
                          ...dados,
                        })

                        // O 1º líder marcado: quem já liderava continua
                        if (
                          dados.lider &&
                          !(atual.cargos ?? []).some((cargo) => cargo.lider)
                        ) {
                          for (const id of lideresDo(atual)) {
                            const dele = (atual.cargos ?? []).find(
                              (cargo) => cargo.id === id,
                            )

                            if (id !== janela.no.membro.id) {
                              novo = guardarItem(novo, 'cargos', {
                                cargo: '',
                                funcoes: [],
                                chefe: '',
                                ...dele,
                                id,
                                lider: true,
                              })
                            }
                          }
                        }

                        return novo
                      }),
                    )
                  }
                />
              ) : (
                <div className="org-perfil">
                  <p>
                    <strong>{janela.no.cargo || 'Sem cargo'}</strong>
                    {janela.no.chefe &&
                      ` · responde a ${nomeDe(janela.no.chefe)}`}
                  </p>
                  {janela.no.funcoes.length > 0 && (
                    <ul className="org-perfil-funcoes">
                      {janela.no.funcoes.map((funcao) => (
                        <li key={funcao}>{funcao}</li>
                      ))}
                    </ul>
                  )}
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
              )}
            </>
          )}
        </JanelaNaPagina>
      )}
    </section>
  )
}

/** Uma pessoa: hexágono na cor dela, nome, cargo e funções; e quem responde a ela. */
function NoDoOrganograma({ no, nivel, lideres, fotos, aoAbrir }) {
  const { membro, cargo, funcoes, filhos } = no
  const lider = nivel === 0 && filhos.length > 0

  return (
    <li>
      <button
        type="button"
        className={`org-pessoa materia-cor-${membro.cor}${lider ? ' lider' : ''}`}
        onClick={(evento) =>
          aoAbrir(no, evento.currentTarget.getBoundingClientRect())
        }
        aria-label={`${membro.nome}${cargo ? `, ${cargo}` : ''}. Abrir perfil`}
      >
        <span className="org-hexagono" aria-hidden="true">
          {fotos.get(membro.id) ? (
            <img className="org-foto" src={fotos.get(membro.id)} alt="" />
          ) : (
            <svg viewBox="0 0 64 64" className="org-silhueta">
              <circle cx="32" cy="24" r="11" className="org-rosto" />
              <path
                d="M10 62c1-14 10-22 22-22s21 8 22 22z"
                className="org-corpo"
              />
              <path d="M27 40l5 9 5-9z" className="org-gola" />
            </svg>
          )}
        </span>
        {lider && (
          <span className="org-estrelas" aria-hidden="true">
            ★
          </span>
        )}
        <strong className="org-nome">
          {lideres.includes(membro.id) && (
            <span className="org-coroa" title="Líder do grupo">
              ★{' '}
            </span>
          )}
          {membro.nome}
        </strong>
        <span className={`org-cargo${cargo ? '' : ' vazio'}`}>
          {cargo || '+ cargo'}
        </span>
        {funcoes.length > 0 && (
          <span className="org-funcoes">
            {funcoes.map((funcao, indice) => (
              <span key={indice} className="org-funcao">
                <span className="org-pontos" aria-hidden="true">
                  {'•'.repeat(Math.max(2, 5 - indice))}
                </span>
                {funcao}
              </span>
            ))}
          </span>
        )}
      </button>
      {filhos.length > 0 && (
        <ul className="org-arvore">
          {filhos.map((filho) => (
            <NoDoOrganograma
              key={filho.membro.id}
              no={filho}
              nivel={nivel + 1}
              lideres={lideres}
              fotos={fotos}
              aoAbrir={aoAbrir}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

function EditarCargo({
  no,
  lider: jaLider,
  ultimoLider,
  chefes,
  aoSalvar,
  aoCancelar,
}) {
  const [cargo, setCargo] = useState(no.cargo)
  const [funcoes, setFuncoes] = useState(no.funcoes.join('\n'))
  const [chefe, setChefe] = useState(no.chefe ?? '')
  const [lider, setLider] = useState(jaLider)

  return (
    <form
      className="comu-form"
      onSubmit={(evento) => {
        evento.preventDefault()
        aoSalvar({
          cargo: cargo.trim(),
          funcoes: funcoes
            .split('\n')
            .map((funcao) => funcao.trim())
            .filter(Boolean)
            .slice(0, 8),
          chefe,
          lider,
        })
      }}
    >
      <label>
        Cargo
        <input
          type="text"
          value={cargo}
          maxLength={40}
          autoFocus
          list="org-cargos"
          placeholder="Ex.: Scrum Master"
          onChange={(evento) => setCargo(evento.target.value)}
        />
        <datalist id="org-cargos">
          {CARGOS_SUGERIDOS.map((sugestao) => (
            <option key={sugestao} value={sugestao} />
          ))}
        </datalist>
      </label>
      <label>
        Funções (uma por linha)
        <textarea
          value={funcoes}
          rows={4}
          placeholder={'Ex.:\nConduzir as dailies\nRevisar entregas'}
          onChange={(evento) => setFuncoes(evento.target.value)}
        />
      </label>
      <label>
        Responde a
        <select
          value={chefe}
          onChange={(evento) => setChefe(evento.target.value)}
        >
          <option value="">Ninguém (fica no topo)</option>
          {chefes.map((membro) => (
            <option key={membro.id} value={membro.id}>
              {membro.nome}
            </option>
          ))}
        </select>
      </label>
      <label className="comu-marcar">
        <input
          type="checkbox"
          checked={lider}
          disabled={ultimoLider}
          onChange={(evento) => setLider(evento.target.checked)}
        />
        Líder do grupo (edita o Backlog e vê o engajamento)
      </label>
      {ultimoLider && (
        <small className="comu-nota">
          É o único líder: marque outra pessoa como líder antes de tirar.
        </small>
      )}
      <div className="comu-form-botoes">
        <button type="button" className="comu-botao" onClick={aoCancelar}>
          Cancelar
        </button>
        <button type="submit" className="comu-botao comu-botao-forte">
          Salvar
        </button>
      </div>
    </form>
  )
}

/** Engajamento de um integrante (só os líderes veem). */
function EngajamentoDoIntegrante({ grupo, membro }) {
  const dados = engajamentoDe(membro.id, grupo)
  const parte = (valor, total) =>
    total ? `${Math.round((valor / total) * 100)}%` : '—'

  return (
    <section
      className={`org-engajamento materia-cor-${membro.cor}`}
      aria-label={`Engajamento de ${membro.nome}`}
    >
      <h3>Engajamento</h3>
      <p className="org-numeros">
        <span>
          <strong>
            {dados.feitas}/{dados.tarefas}
          </strong>{' '}
          feitas
        </span>
        <span>
          <strong>{parte(dados.noPrazo, dados.feitasComPrazo)}</strong> no prazo
        </span>
        <span className={dados.atrasadas ? 'alerta' : ''}>
          <strong>{dados.atrasadas}</strong>{' '}
          {dados.atrasadas === 1 ? 'atrasada' : 'atrasadas'}
        </span>
        <span>
          <strong>{dados.fazendo}</strong> fazendo
        </span>
        <span>
          <strong>{dados.recados + dados.respostas}</strong> recados
        </span>
      </p>
      <p className="comu-nota org-engajamento-pe">
        {dados.ultimaContribuicao
          ? `Última contribuição em ${new Date(dados.ultimaContribuicao).toLocaleDateString('pt-BR')}`
          : 'Nenhuma contribuição registrada ainda'}{' '}
        · só os líderes veem isto.
      </p>
    </section>
  )
}

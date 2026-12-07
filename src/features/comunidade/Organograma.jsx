import { useState } from 'react'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import { DisponibilidadeIndividual } from './Disponibilidade'
import { guardarItem, vivos } from './grupo'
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
export default function Organograma({ grupo, mudar }) {
  const [janela, setJanela] = useState(null)
  const cargos = grupo.cargos ?? []
  const arvore = montarOrganograma(grupo.membros, cargos)
  const membros = grupo.membros.filter((membro) => !membro.saiu)
  const semCargo = membros.every(
    (membro) => !cargos.find((cargo) => cargo.id === membro.id)?.cargo,
  )

  return (
    <section className="org" aria-labelledby="org-titulo">
      <header className="org-topo">
        <h3 id="org-titulo">Organograma do grupo</h3>
        <p className="comu-nota">
          {semCargo
            ? 'Clique em cada pessoa para dar um cargo, as funções e a quem ela responde.'
            : 'Clique numa pessoa para mudar o cargo, as funções ou a quem responde.'}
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
              aoAbrir={(no, origem) => setJanela({ no, origem })}
            />
          ))}
        </ul>
      </div>

      {janela && (
        <JanelaNaPagina
          origem={janela.origem}
          largura={520}
          rotulo={janela.no.membro.nome}
          className="comu-janela"
          aoFechar={() => setJanela(null)}
        >
          {(fechar) => (
            <>
              <h2 className="org-janela-nome">{janela.no.membro.nome}</h2>
              <DisponibilidadeIndividual
                grupo={grupo}
                membro={janela.no.membro}
              />
              <EditarCargo
                no={janela.no}
                chefes={membros.filter(
                  (membro) =>
                    !subordinadosDe(janela.no.membro.id, vivos(cargos)).has(
                      membro.id,
                    ),
                )}
                aoCancelar={() => fechar()}
                aoSalvar={(dados) =>
                  fechar(() =>
                    mudar((atual) =>
                      guardarItem(atual, 'cargos', {
                        id: janela.no.membro.id,
                        ...dados,
                      }),
                    ),
                  )
                }
              />
            </>
          )}
        </JanelaNaPagina>
      )}
    </section>
  )
}

/** Uma pessoa: hexágono na cor dela, nome, cargo e funções; e quem responde a ela. */
function NoDoOrganograma({ no, nivel, aoAbrir }) {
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
        aria-label={`${membro.nome}${cargo ? `, ${cargo}` : ''}. Editar cargo`}
      >
        <span className="org-hexagono" aria-hidden="true">
          <svg viewBox="0 0 64 64" className="org-silhueta">
            <circle cx="32" cy="24" r="11" className="org-rosto" />
            <path
              d="M10 62c1-14 10-22 22-22s21 8 22 22z"
              className="org-corpo"
            />
            <path d="M27 40l5 9 5-9z" className="org-gola" />
          </svg>
        </span>
        {lider && (
          <span className="org-estrelas" aria-hidden="true">
            ★
          </span>
        )}
        <strong className="org-nome">{membro.nome}</strong>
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
              aoAbrir={aoAbrir}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

function EditarCargo({ no, chefes, aoSalvar, aoCancelar }) {
  const [cargo, setCargo] = useState(no.cargo)
  const [funcoes, setFuncoes] = useState(no.funcoes.join('\n'))
  const [chefe, setChefe] = useState(no.chefe ?? '')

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

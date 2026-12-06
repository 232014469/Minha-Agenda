import { useState } from 'react'
import { useDados } from '../../dados/useDados'
import { MENCOES } from '../notas/notas'
import { DISCIPLINAS } from './dadosFluxograma'
import {
  MENCOES_FINAIS,
  SEM_EQUIVALENCIA,
  disciplinaAutomatica,
  disciplinaDaMateria,
  situacaoDaMateria,
  vinculoDaMateria,
} from './finalizar'

// Só as obrigatórias (as optativas do fluxograma não têm código)
const OBRIGATORIAS = DISCIPLINAS.filter((disciplina) => disciplina.codigo)
import './FinalizarMateria.css'

const NOME_DA_MENCAO = Object.fromEntries(
  MENCOES.map((mencao) => [mencao.sigla, mencao.nome]),
)

/**
 * Situação da matéria: quando as aulas acabam, "Finalizar matéria" a deixa
 * como cursada (passando ou não) e tira as aulas da grade. A menção final
 * entra quando sair; com menção que aprova, a disciplina é marcada no
 * fluxograma. Dá para trocar a menção ou reabrir a matéria a qualquer hora.
 */
export default function FinalizarMateria({ materia, previsao }) {
  const {
    finalizarMateria,
    reabrirMateria,
    definirEquivalencia,
    fluxogramaAtivo,
  } = useDados()
  const [escolhendo, setEscolhendo] = useState(false)
  const situacao = situacaoDaMateria(materia)
  const mencao = materia.finalizada?.mencao ?? null
  const noFluxograma = Boolean(disciplinaDaMateria(materia))
  const vinculo = vinculoDaMateria(materia)
  const automatica = disciplinaAutomatica(materia)

  return (
    <section
      className={`materia-caixa finalizar finalizar-${situacao}`}
      aria-labelledby="finalizar-titulo"
    >
      <div className="materia-caixa-topo">
        <h2 id="finalizar-titulo">Situação</h2>
        <span className="finalizar-selo">
          {
            {
              cursando: 'Cursando',
              aguardando: 'Cursada',
              aprovada: `Aprovada · ${mencao}`,
              reprovada: `Cursada · ${mencao}`,
            }[situacao]
          }
        </span>
      </div>

      {fluxogramaAtivo && (
        <label className="finalizar-equivale">
          Conta no fluxograma como
          <select
            value={materia.equivaleA ?? ''}
            onChange={(evento) =>
              definirEquivalencia(materia.id, evento.target.value)
            }
          >
            <option value="">
              {automatica
                ? `${automatica.disciplina.nome} (automático)`
                : 'Nenhuma (automático)'}
            </option>
            <option value={SEM_EQUIVALENCIA}>Não conta no fluxograma</option>
            {OBRIGATORIAS.map((disciplina) => (
              <option key={disciplina.id} value={disciplina.id}>
                {disciplina.nome} ({disciplina.codigo})
              </option>
            ))}
          </select>
          {vinculo?.equivalencia && (
            <span className="finalizar-dica">
              Por equivalência: ao ser aprovada, marca {vinculo.disciplina.nome}{' '}
              como cursada.
            </span>
          )}
        </label>
      )}

      {situacao === 'cursando' && !escolhendo && (
        <>
          <p className="finalizar-texto">
            As aulas já acabaram? Finalize a matéria: ela passa a contar como
            cursada, mesmo sem a menção final.
          </p>
          <button
            type="button"
            className="materia-botao materia-botao-forte"
            onClick={() => setEscolhendo(true)}
          >
            Finalizar matéria
          </button>
        </>
      )}

      {(situacao !== 'cursando' || escolhendo) && (
        <fieldset className="finalizar-mencoes">
          <legend>Menção final</legend>
          <div>
            {MENCOES_FINAIS.map((sigla) => (
              <button
                key={sigla}
                type="button"
                className={`finalizar-mencao${
                  ['SS', 'MS', 'MM'].includes(sigla) ? ' aprova' : ' reprova'
                }`}
                aria-pressed={mencao === sigla}
                title={NOME_DA_MENCAO[sigla]}
                onClick={() => {
                  finalizarMateria(materia.id, sigla)
                  setEscolhendo(false)
                }}
              >
                {sigla}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="finalizar-sem-mencao"
            aria-pressed={situacao === 'aguardando'}
            onClick={() => {
              finalizarMateria(materia.id, null)
              setEscolhendo(false)
            }}
          >
            Ainda não saiu
          </button>
        </fieldset>
      )}

      {situacao === 'aguardando' && (
        <p className="finalizar-texto">
          Aguardando a menção final. Quando sair, é só escolher acima.
          {previsao && (
            <>
              {' '}
              Pelas suas notas, a previsão é <strong>{previsao}</strong>.
            </>
          )}
        </p>
      )}
      {situacao === 'aprovada' && (
        <p className="finalizar-texto">
          Aprovada com {mencao} ({NOME_DA_MENCAO[mencao]?.toLowerCase()}).
          {noFluxograma && ' Já está marcada como cursada no fluxograma.'}
        </p>
      )}
      {situacao === 'reprovada' && (
        <p className="finalizar-texto">
          Com {mencao}, a matéria conta como cursada, mas não como aprovada
          {noFluxograma && ' (não é marcada no fluxograma)'}.
        </p>
      )}

      {escolhendo && situacao === 'cursando' && (
        <button
          type="button"
          className="finalizar-link"
          onClick={() => setEscolhendo(false)}
        >
          Cancelar
        </button>
      )}
      {situacao !== 'cursando' && (
        <button
          type="button"
          className="finalizar-link"
          onClick={() => reabrirMateria(materia.id)}
        >
          Reabrir matéria (voltar para cursando)
        </button>
      )}
    </section>
  )
}

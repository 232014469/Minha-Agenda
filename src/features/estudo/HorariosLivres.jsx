import { useEffect, useRef, useState } from 'react'
import { Grade } from '../comunidade/Disponibilidade'
import {
  DIAS_DA_SEMANA,
  DURACOES,
  HORAS_DO_DIA,
  blocosDasHorasLivres,
  horariosDasHorasLivres,
} from './estudo'
import { textoDaDuracao } from './textos'

/** A grade vai de segunda (0) a domingo (6); o estado, de domingo (0). */
const doEstado = (colunaDaGrade) => (colunaDaGrade + 1) % 7

/** Segunda a domingo, na ordem da tela. */
const ORDEM_DOS_DIAS = [1, 2, 3, 4, 5, 6, 0]

/**
 * Os horários livres da semana: a pessoa pinta (clicando ou arrastando) as
 * horas em que pode estudar e escolhe quanto dura cada bloco. Cada trecho
 * livre vira blocos seguidos; o rodízio escolhe o que estudar em cada um.
 */
export default function HorariosLivres({
  horarios,
  aoSalvar,
  aoCancelar,
  textoDoBotao = 'Salvar horários',
  textoDoCancelar = 'Cancelar',
}) {
  const [minutos, setMinutos] = useState(horarios.minutos)
  const [livres, setLivres] = useState(() =>
    horarios.livres.map((horas) => new Set(horas)),
  )
  const pintando = useRef(null)

  useEffect(() => {
    const soltar = () => {
      pintando.current = null
    }

    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)

    return () => {
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', soltar)
    }
  }, [])

  const estaLivre = (dia, hora) => livres[dia].has(hora)

  function marcar(pares, livre) {
    setLivres((atuais) => {
      const novas = atuais.map((horas) => new Set(horas))

      for (const [dia, hora] of pares) {
        if (livre) novas[dia].add(hora)
        else novas[dia].delete(hora)
      }

      return novas
    })
  }

  const alternarVarias = (pares) =>
    marcar(pares, !pares.every(([dia, hora]) => estaLivre(dia, hora)))

  const semana = livres.map((horas) =>
    blocosDasHorasLivres([...horas], minutos),
  )
  const total = semana.reduce((soma, blocos) => soma + blocos.length, 0)

  return (
    <div className="estudo-janela-corpo estudo-horarios-livres">
      <header>
        <h2>Quando você está livre para estudar?</h2>
        <p className="estudo-janela-materia">
          Pinte as horas livres da sua semana (clique ou arraste; o dia ou a
          hora marcam a coluna ou a linha inteira). Cada trecho livre vira
          blocos de estudo, e o rodízio escolhe o que estudar em cada um.
        </p>
      </header>

      <label className="campo" htmlFor="horarios-duracao">
        Duração de cada bloco
        <select
          id="horarios-duracao"
          value={minutos}
          onChange={(evento) => setMinutos(Number(evento.target.value))}
        >
          {DURACOES.map((opcao) => (
            <option key={opcao} value={opcao}>
              {textoDaDuracao(opcao)}
            </option>
          ))}
        </select>
      </label>

      <Grade
        rotulo="Minhas horas livres na semana"
        horas={HORAS_DO_DIA}
        celula={(coluna, hora) => {
          const livre = estaLivre(doEstado(coluna), hora)

          return {
            classe: livre ? 'livre' : '',
            titulo: `${DIAS_DA_SEMANA[doEstado(coluna)]} ${hora}h: ${livre ? 'livre' : 'ocupado'}`,
          }
        }}
        eventos={(coluna, hora) => {
          const dia = doEstado(coluna)

          return {
            'aria-pressed': estaLivre(dia, hora),
            onPointerDown: (evento) => {
              const livre = !estaLivre(dia, hora)

              // No toque, solta a "captura" para o arrasto passar às outras
              evento.currentTarget.releasePointerCapture?.(evento.pointerId)
              pintando.current = livre
              marcar([[dia, hora]], livre)
            },
            onPointerEnter: () => {
              if (pintando.current !== null) {
                marcar([[dia, hora]], pintando.current)
              }
            },
            onClick: (evento) => {
              // Pelo teclado
              if (evento.detail === 0)
                marcar([[dia, hora]], !estaLivre(dia, hora))
            },
          }
        }}
        aoDia={(coluna) =>
          alternarVarias(HORAS_DO_DIA.map((hora) => [doEstado(coluna), hora]))
        }
        aoHora={(hora) =>
          alternarVarias(ORDEM_DOS_DIAS.map((dia) => [dia, hora]))
        }
      />

      <div className="estudo-resumo-horarios" aria-live="polite">
        <p>
          <strong>
            {total} {total === 1 ? 'bloco' : 'blocos'} de{' '}
            {textoDaDuracao(minutos)}
          </strong>{' '}
          por semana
        </p>
        {/* Sempre os 7 dias: o tamanho não muda ao pintar (senão a janela,
            centrada, se mexe embaixo do dedo no meio do arrasto) */}
        <ul>
          {ORDEM_DOS_DIAS.map((dia) => (
            <li key={dia}>
              <span>{DIAS_DA_SEMANA[dia]}</span>{' '}
              {semana[dia].length ? semana[dia].join(' · ') : '—'}
            </li>
          ))}
        </ul>
      </div>

      <div className="estudo-acoes">
        <button
          type="button"
          className="estudo-botao principal"
          onClick={() =>
            aoSalvar(
              horariosDasHorasLivres(
                livres.map((horas) => [...horas].sort((a, b) => a - b)),
                minutos,
              ),
            )
          }
        >
          {textoDoBotao}
        </button>
        {aoCancelar && (
          <button type="button" className="estudo-botao" onClick={aoCancelar}>
            {textoDoCancelar}
          </button>
        )}
        <button
          type="button"
          className="estudo-botao"
          onClick={() => setLivres(livres.map(() => new Set()))}
        >
          Limpar
        </button>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { useDados } from '../../dados/useDados'
import { cargaHorariaDe } from '../faltas/faltas'
import { disciplinaDaMateria } from '../materias/finalizar'
import { MENCOES, formatarIRA, iraComOSemestre } from './ira'
import { useResumoDoIRA } from './iraGuardado'
import './IraDoCurso.css'

const codigoDa = (materia) =>
  materia.codigo || disciplinaDaMateria(materia)?.codigo || materia.id

/**
 * O IRA do histórico e como ele fica com as menções do semestre atual: as
 * das matérias já finalizadas e as que a pessoa simula nas outras.
 */
export default function IraDoCurso() {
  const { materias, semestre, progressoCurso } = useDados()
  const resumo = useResumoDoIRA()
  const [simuladas, setSimuladas] = useState({})

  // Histórico importado antes do IRA existir: só o convite para reimportar
  if (!resumo) {
    return progressoCurso ? (
      <p className="ira-convite" role="note">
        📈 Importe o histórico de novo para calcular o seu IRA e simular como
        ele fica com as menções deste semestre.
      </p>
    ) : null
  }

  const doSemestre = materias.filter((materia) => materia.periodo === semestre)
  const itens = doSemestre.map((materia) => {
    const finalizada = materia.finalizada?.mencao

    return {
      materia,
      finalizada: Boolean(finalizada),
      codigo: codigoDa(materia),
      ch: cargaHorariaDe(materia),
      mencao: finalizada || simuladas[materia.id] || null,
    }
  })
  const conta = iraComOSemestre(resumo, itens, semestre)
  const diferenca =
    conta.antes !== null && conta.depois !== null
      ? conta.depois - conta.antes
      : 0
  const repetidas = resumo.ultimo === semestre ? resumo.jaContadas : []
  const simular = (mencao) =>
    setSimuladas(
      Object.fromEntries(
        itens
          .filter((item) => !item.finalizada)
          .map((item) => [item.materia.id, mencao]),
      ),
    )

  return (
    <section className="secao-caixa ira" aria-labelledby="ira-titulo">
      <header className="ira-topo">
        <div>
          <h2 id="ira-titulo">IRA</h2>
          <p>
            Calculado do histórico importado (até {resumo.ultimo}) e simulado
            com as menções de {semestre}.
          </p>
        </div>
        <div className="ira-numeros">
          <div className="ira-numero">
            <span>Atual</span>
            <strong>{formatarIRA(conta.antes)}</strong>
          </div>
          <span className="ira-seta" aria-hidden="true">
            →
          </span>
          <div className="ira-numero ira-numero-novo">
            <span>Com {semestre}</span>
            <strong>{formatarIRA(conta.depois)}</strong>
            {conta.contadas > 0 && Math.abs(diferenca) >= 0.00005 && (
              <em className={diferenca > 0 ? 'ira-sobe' : 'ira-desce'}>
                {diferenca > 0 ? '▲' : '▼'} {formatarIRA(Math.abs(diferenca))}
              </em>
            )}
          </div>
        </div>
      </header>

      {itens.length > 0 ? (
        <>
          <div className="ira-atalhos" role="group" aria-label="Simular todas">
            <span>Simular todas:</span>
            {['SS', 'MS', 'MM'].map((mencao) => (
              <button
                key={mencao}
                type="button"
                onClick={() => simular(mencao)}
              >
                {mencao}
              </button>
            ))}
            <button type="button" onClick={() => setSimuladas({})}>
              Limpar
            </button>
          </div>
          <ul className="ira-lista">
            {itens.map((item) => (
              <li
                key={item.materia.id}
                className={`materia-cor-${item.materia.cor}`}
              >
                <span className="ira-nome" title={item.materia.nome}>
                  {item.materia.nome}
                </span>
                <span className="ira-ch">{item.ch} h</span>
                {repetidas.includes(item.codigo) ? (
                  <span className="ira-fixa" title="Já está no histórico">
                    no histórico
                  </span>
                ) : item.finalizada ? (
                  <span className="ira-fixa" title="Menção da finalização">
                    {item.mencao} ✓
                  </span>
                ) : (
                  <select
                    aria-label={`Menção simulada de ${item.materia.nome}`}
                    value={item.mencao ?? ''}
                    onChange={(evento) =>
                      setSimuladas((atuais) => ({
                        ...atuais,
                        [item.materia.id]: evento.target.value,
                      }))
                    }
                  >
                    <option value="">—</option>
                    {MENCOES.map((mencao) => (
                      <option key={mencao} value={mencao}>
                        {mencao}
                      </option>
                    ))}
                  </select>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="ira-vazio">Nenhuma matéria cadastrada em {semestre}.</p>
      )}

      <p className="ira-nota">
        Estimativa pela Resolução CEG nº 1/2020: média das menções (SS 5, MS 4,
        MM 3, MI 2, II 1, SR 0) ponderada pela carga horária e pelo semestre do
        curso em que foi cursada (peso até 6; {semestre} tem peso{' '}
        {conta.pesoDoSemestre}). Trancamentos e dispensas não contam. O valor
        oficial é o do SIGAA.
      </p>
    </section>
  )
}

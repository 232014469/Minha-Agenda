import { useState } from 'react'
import { nomeDoSemestre } from '../../dados/armazenamento'
import { useDados } from '../../dados/useDados'
import { useSecaoOculta } from '../../shared/useSecaoOculta'
import '../../shared/secao.css'
import { descreverHorarios, lerAtestado } from './horarios'
import { materiaDaTurma } from './turmas'
import './ImportarGrade.css'

/**
 * Importar a grade do SIGAA: colar o atestado (ou comprovante) de matrícula
 * e cada turma vira uma matéria do semestre, com os dias e horários das
 * aulas, a sala e a carga horária. Matérias que já existem ganham só os
 * horários (o nome e a cor ficam). Antes de importar, mostra o que leu.
 */
export default function ImportarGrade() {
  const { todos, materias, semestre, importarGrade } = useDados()
  const [oculta, alternarOculta] = useSecaoOculta('grade')
  // Quantas matérias do semestre já têm horário (para o resumo)
  const comHorario = materias.filter(
    (materia) => Array.isArray(materia.horarios) && materia.horarios.length,
  ).length
  const [aberto, setAberto] = useState(false)
  const [texto, setTexto] = useState('')
  const [lido, setLido] = useState(null)
  const [periodo, setPeriodo] = useState('')
  const [feito, setFeito] = useState(null)

  function ler(evento) {
    evento.preventDefault()

    const resultado = lerAtestado(texto)

    setLido(resultado ?? 'erro')
    setPeriodo(resultado?.periodo ?? '')
  }

  function fechar() {
    setAberto(false)
    setTexto('')
    setLido(null)
  }

  const turmas = lido && lido !== 'erro' ? lido.turmas : []
  const comStatus = turmas.map((turma) => ({
    turma,
    existente: materiaDaTurma(todos.materias, turma, periodo.trim()),
  }))
  const periodoValido = /^\d{4}\.[1-4]$/.test(periodo.trim())

  function importar() {
    const atualizadas = comStatus.filter((item) => item.existente).length

    importarGrade(periodo.trim(), turmas)
    setFeito({
      periodo: periodo.trim(),
      total: turmas.length,
      atualizadas,
      novas: turmas.length - atualizadas,
    })
    fechar()
  }

  const resumo = comHorario
    ? `${comHorario} de ${materias.length} ${materias.length === 1 ? 'matéria' : 'matérias'} de ${nomeDoSemestre(semestre)} com horário`
    : 'Nenhuma matéria com horário ainda'

  // Recolhida: só o título, o resumo e o botão de mostrar
  if (oculta && !aberto) {
    return (
      <section
        className="secao-caixa grade-importar grade-recolhida"
        aria-labelledby="grade-titulo"
      >
        <header className="grade-topo">
          <h2 id="grade-titulo">Grade do SIGAA</h2>
          <span className="grade-resumo">{resumo}</span>
          <button
            type="button"
            className="grade-alternar"
            aria-label="Mostrar grade do SIGAA"
            aria-expanded="false"
            onClick={alternarOculta}
          >
            Mostrar
          </button>
        </header>
      </section>
    )
  }

  return (
    <section
      className="secao-caixa grade-importar"
      aria-labelledby="grade-titulo"
    >
      <header className="grade-topo">
        <h2 id="grade-titulo">Grade do SIGAA</h2>
        {!aberto && (
          <button
            type="button"
            className="grade-alternar"
            aria-label="Ocultar grade do SIGAA"
            aria-expanded="true"
            onClick={alternarOculta}
          >
            Ocultar
          </button>
        )}
      </header>
      <p className="grade-explica">
        Cole o atestado de matrícula e as matérias do semestre ganham os dias e
        horários das aulas, a sala, o professor e a carga horária. O seu nome e
        a sua matrícula não são guardados.
      </p>
      {!aberto && comHorario > 0 && !feito && (
        <p className="grade-feito">✓ {resumo}</p>
      )}

      {feito && !aberto && (
        <p className="grade-feito" role="status">
          ✓ {feito.total} {feito.total === 1 ? 'matéria' : 'matérias'} com
          horário em {nomeDoSemestre(feito.periodo)}
          {feito.atualizadas > 0 &&
            ` (${feito.atualizadas} ${feito.atualizadas === 1 ? 'atualizada' : 'atualizadas'}${
              feito.novas > 0
                ? `, ${feito.novas} ${feito.novas === 1 ? 'nova' : 'novas'}`
                : ''
            })`}
          .
        </p>
      )}

      {!aberto ? (
        <button
          type="button"
          className="secao-botao"
          onClick={() => {
            setAberto(true)
            setFeito(null)
          }}
        >
          {comHorario ? 'Atualizar grade do SIGAA' : 'Importar grade do SIGAA'}
        </button>
      ) : !turmas.length ? (
        <form className="grade-colar" onSubmit={ler}>
          <ol className="grade-passos">
            <li>
              No SIGAA: <strong>Ensino → Atestado de Matrícula</strong> (ou
              Comprovante).
            </li>
            <li>No PDF, selecione tudo (Cmd+A ou Ctrl+A) e copie.</li>
            <li>Cole aqui embaixo.</li>
          </ol>
          <label>
            Texto do atestado
            <textarea
              rows={6}
              value={texto}
              onChange={(evento) => {
                setTexto(evento.target.value)
                setLido(null)
              }}
              placeholder="TURMAS MATRICULADAS: 5 …"
            />
          </label>
          {lido === 'erro' && (
            <p className="grade-erro" role="alert">
              Não achei as turmas nesse texto. Confira se copiou o atestado
              inteiro, com a parte das turmas matriculadas.
            </p>
          )}
          <div className="grade-acoes">
            <button
              type="submit"
              className="secao-botao"
              disabled={!texto.trim()}
            >
              Ler grade
            </button>
            <button type="button" className="grade-cancelar" onClick={fechar}>
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <div className="grade-previa">
          <label className="grade-periodo">
            Semestre
            <input
              type="text"
              value={periodo}
              maxLength={20}
              placeholder="2026.2"
              onChange={(evento) => setPeriodo(evento.target.value)}
            />
          </label>
          <ul aria-label="Turmas lidas">
            {comStatus.map(({ turma, existente }) => (
              <li key={turma.codigo} className="grade-turma">
                <span className="grade-turma-topo">
                  <strong>{existente?.nome ?? turma.nome}</strong>
                  <span className={`grade-etiqueta${existente ? '' : ' nova'}`}>
                    {existente ? 'Atualizar' : 'Nova'}
                  </span>
                </span>
                <span>
                  {turma.horarios.length
                    ? descreverHorarios(turma.horarios)
                    : 'Sem horário'}
                  {turma.local && ` · ${turma.local}`}
                </span>
                <small>
                  {turma.codigo}
                  {turma.turma && ` · turma ${turma.turma}`}
                  {turma.cargaHoraria && ` · ${turma.cargaHoraria} h`}
                </small>
              </li>
            ))}
          </ul>
          <div className="grade-acoes">
            <button
              type="button"
              className="secao-botao"
              disabled={!periodoValido}
              onClick={importar}
            >
              Importar {turmas.length}{' '}
              {turmas.length === 1 ? 'matéria' : 'matérias'}
            </button>
            <button
              type="button"
              className="grade-cancelar"
              onClick={() => setLido(null)}
            >
              Voltar
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

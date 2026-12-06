import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  MENCOES_FINAIS,
  MENCOES_QUE_APROVAM,
  disciplinaDaMateria,
} from '../features/materias/finalizar'
import { DadosContexto } from './contexto'
import {
  CORES,
  lerDados,
  proximoId,
  salvarDados,
  semestreDaData,
  validarDados,
  validarProgressoCurso,
} from './armazenamento'
import {
  EVENTO_CONCLUIU,
  EVENTO_FALTA,
  EVENTO_TRISTE,
} from '../shared/gatinhos/gatos'
import { useSincronizacao } from '../sync/useSincronizacao'
import { encerrarAtrasadas } from './vencidas'
import { camposDaTurma, materiaDaTurma } from '../features/grade/turmas'

// Quando o item mudou, para a sincronização saber qual versão é a mais nova.
const agora = () => Date.now()

/** De quanto em quanto tempo confere as atrasadas com a aba aberta (1 h). */
const CONFERE_ATRASADAS_MS = 60 * 60 * 1000

/**
 * Guarda as matérias e tarefas no navegador e entrega as ações para
 * as telas. As telas recebem só o que é do semestre escolhido; o backup usa
 * `todos`, com todos os semestres.
 */
export default function DadosProvider({ children, opcoesDaSincronizacao }) {
  // Atrasada há uma semana ou mais vira "não realizada" (ver vencidas.js)
  const [dados, setDados] = useState(() => encerrarAtrasadas(lerDados()))
  // Dados que chegam de outro aparelho pela sincronização.
  const substituir = useCallback(
    (novos) => setDados(encerrarAtrasadas(novos)),
    [],
  )

  // Com a aba aberta por dias, confere de novo de tempos em tempos
  useEffect(() => {
    const relogio = setInterval(
      () => setDados((atuais) => encerrarAtrasadas(atuais)),
      CONFERE_ATRASADAS_MS,
    )

    return () => clearInterval(relogio)
  }, [])
  const sincronizacao = useSincronizacao(
    dados,
    substituir,
    opcoesDaSincronizacao,
  )
  // Salva a cada mudança. Gravar de novo os mesmos dados não tem efeito
  // nenhum, então pode rodar durante a renderização.
  const salvou = useMemo(() => salvarDados(dados), [dados])

  const escolherSemestre = useCallback((semestre) => {
    setDados((atuais) => ({ ...atuais, semestre }))
  }, [])

  /** Soma (ou tira, com número negativo) horas de falta numa matéria. */
  const registrarFalta = useCallback((id, horas) => {
    setDados((atuais) => ({
      ...atuais,
      materias: atuais.materias.map((materia) =>
        materia.id === id
          ? {
              ...materia,
              faltas: Math.max(0, (materia.faltas ?? 0) + horas),
              alteradoEm: agora(),
            }
          : materia,
      ),
    }))

    // Mais uma falta: o mascote reclama (ver Mascote).
    if (horas > 0) window.dispatchEvent(new CustomEvent(EVENTO_FALTA))
  }, [])

  /**
   * Notas pela matéria: `regraDeNotas` (como o professor calcula) e as
   * avaliações avulsas (as que não são atividades, como participação).
   */
  const ajustarNotasDaMateria = useCallback((id, mudancas) => {
    const limpas = {}

    if ('regraDeNotas' in mudancas) limpas.regraDeNotas = mudancas.regraDeNotas
    if (Array.isArray(mudancas.avaliacoes)) {
      limpas.avaliacoes = mudancas.avaliacoes
    }

    setDados((atuais) => ({
      ...atuais,
      materias: atuais.materias.map((materia) =>
        materia.id === id
          ? { ...materia, ...limpas, alteradoEm: agora() }
          : materia,
      ),
    }))
  }, [])

  const definirCargaHoraria = useCallback((id, horas) => {
    setDados((atuais) => ({
      ...atuais,
      materias: atuais.materias.map((materia) =>
        materia.id === id
          ? { ...materia, cargaHoraria: horas, alteradoEm: agora() }
          : materia,
      ),
    }))
  }, [])

  /** Nome do professor (ou professores) da matéria; vazio tira. */
  const definirProfessor = useCallback((id, nome) => {
    const professor = String(nome ?? '')
      .trim()
      .slice(0, 120)

    setDados((atuais) => ({
      ...atuais,
      materias: atuais.materias.map((materia) => {
        if (materia.id !== id) return materia

        const atualizada = { ...materia, professor, alteradoEm: agora() }

        if (!professor) delete atualizada.professor

        return atualizada
      }),
    }))
  }, [])

  /** Cadastra a matéria e passa a mostrar o semestre dela. */
  const adicionarMateria = useCallback(
    ({ nome, periodo, cor, cargaHoraria }) => {
      setDados((atuais) => ({
        ...atuais,
        semestre: periodo || '',
        materias: [
          ...atuais.materias,
          {
            id: proximoId(atuais.materias),
            nome,
            periodo: periodo || '',
            ...(cargaHoraria && { cargaHoraria }),
            cor: CORES.includes(cor)
              ? cor
              : CORES[atuais.materias.length % CORES.length],
            // Começo do período de aula do semestre (ver periodosLetivos)
            criadaEm: agora(),
            alteradoEm: agora(),
          },
        ],
      }))
    },
    [],
  )

  /**
   * Grade do SIGAA (ver features/grade): cada turma atualiza a matéria do
   * semestre que já existe (horários, sala, código e carga; o nome e a cor
   * ficam) ou vira uma matéria nova. Passa a mostrar esse semestre.
   */
  const importarGrade = useCallback((periodo, turmas) => {
    setDados((atuais) => {
      const materias = [...atuais.materias]

      for (const turma of turmas) {
        const existente = materiaDaTurma(materias, turma, periodo)

        if (existente) {
          const indice = materias.indexOf(existente)

          materias[indice] = {
            ...existente,
            ...camposDaTurma(turma),
            alteradoEm: agora(),
          }
        } else {
          const usadas = new Set(
            materias
              .filter((materia) => materia.periodo === periodo)
              .map((materia) => materia.cor),
          )

          materias.push({
            id: proximoId(materias),
            nome: turma.nome,
            periodo,
            cor:
              CORES.find((cor) => !usadas.has(cor)) ??
              CORES[materias.length % CORES.length],
            ...camposDaTurma(turma),
            criadaEm: agora(),
            alteradoEm: agora(),
          })
        }
      }

      return { ...atuais, semestre: periodo, materias }
    })
  }, [])

  const removerMateria = useCallback((id) => {
    setDados((atuais) => ({
      ...atuais,
      materias: atuais.materias.filter((materia) => materia.id !== id),
      tarefas: atuais.tarefas.filter((tarefa) => tarefa.materiaId !== id),
      removidos: [
        ...atuais.removidos,
        `m:${id}`,
        ...atuais.tarefas
          .filter((tarefa) => tarefa.materiaId === id)
          .map((tarefa) => `t:${tarefa.id}`),
      ],
    }))
  }, [])

  const adicionarTarefa = useCallback((tarefa) => {
    setDados((atuais) => ({
      ...atuais,
      tarefas: [
        ...atuais.tarefas,
        {
          ...tarefa,
          id: proximoId(atuais.tarefas),
          status: 'A_FAZER',
          alteradoEm: agora(),
        },
      ],
    }))
  }, [])

  const alterarStatus = useCallback((id, status) => {
    setDados((atuais) => ({
      ...atuais,
      tarefas: atuais.tarefas.map((tarefa) =>
        tarefa.id === id ? { ...tarefa, status, alteradoEm: agora() } : tarefa,
      ),
    }))

    // O mascote comemora ou fica triste (ver Mascote).
    if (status === 'CONCLUIDA') {
      window.dispatchEvent(new CustomEvent(EVENTO_CONCLUIU))
    } else if (status === 'NAO_REALIZADA') {
      window.dispatchEvent(new CustomEvent(EVENTO_TRISTE))
    }
  }, [])

  /**
   * Muda título, tipo, data, descrição ou a parte de nota (se é avaliativa,
   * a nota, de quanto, o peso e se é substitutiva) de uma tarefa já salva.
   * Nota `null` apaga a nota.
   */
  const editarTarefa = useCallback((id, mudancas) => {
    const permitidas = [
      'titulo',
      'tipo',
      'prazo',
      'descricao',
      'nota',
      'notaMaxima',
      'peso',
      'substitutiva',
      'avaliativa',
    ]
    const limpas = Object.fromEntries(
      Object.entries(mudancas).filter(([campo]) => permitidas.includes(campo)),
    )

    setDados((atuais) => ({
      ...atuais,
      tarefas: atuais.tarefas.map((tarefa) =>
        tarefa.id === id
          ? { ...tarefa, ...limpas, alteradoEm: agora() }
          : tarefa,
      ),
    }))
  }, [])

  const removerTarefa = useCallback((id) => {
    setDados((atuais) => ({
      ...atuais,
      tarefas: atuais.tarefas.filter((tarefa) => tarefa.id !== id),
      removidos: [...atuais.removidos, `t:${id}`],
    }))
    window.dispatchEvent(new CustomEvent(EVENTO_TRISTE))
  }, [])

  /** Marca ou desmarca uma disciplina do fluxograma como cursada. */
  const alternarCursada = useCallback((id) => {
    setDados((atuais) => ({
      ...atuais,
      cursadas: atuais.cursadas.includes(id)
        ? atuais.cursadas.filter((item) => item !== id)
        : [...atuais.cursadas, id],
    }))
  }, [])

  /**
   * Finaliza a matéria (as aulas acabaram: fica "cursada", passando ou não)
   * e guarda a menção final, se já saiu. Com menção que aprova, a disciplina
   * é marcada no fluxograma; trocar para uma que reprova (ou reabrir) tira a
   * marca que a finalização tinha posto.
   */
  const finalizarMateria = useCallback((id, mencao = null) => {
    setDados((atuais) => {
      const materia = atuais.materias.find((item) => item.id === id)

      if (!materia) return atuais

      const anterior = materia.finalizada
      const aprova = MENCOES_QUE_APROVAM.includes(mencao)
      const disciplina = disciplinaDaMateria(materia)
      let cursadas = atuais.cursadas
      let marcou = null

      if (anterior?.marcou && !aprova) {
        cursadas = cursadas.filter((item) => item !== anterior.marcou)
      }
      if (aprova && disciplina) {
        if (!cursadas.includes(disciplina.id)) {
          cursadas = [...cursadas, disciplina.id]
          marcou = disciplina.id
        } else {
          marcou = anterior?.marcou ?? null
        }
      }

      return {
        ...atuais,
        cursadas,
        materias: atuais.materias.map((item) =>
          item.id === id
            ? {
                ...item,
                finalizada: {
                  em: anterior?.em ?? agora(),
                  mencao: MENCOES_FINAIS.includes(mencao) ? mencao : null,
                  ...(marcou && { marcou }),
                },
                alteradoEm: agora(),
              }
            : item,
        ),
      }
    })
  }, [])

  /**
   * Liga a matéria a uma disciplina do fluxograma (equivalência escolhida à
   * mão), "nenhuma", ou volta ao automático (valor vazio). Se ela já foi
   * aprovada, a marca no fluxograma muda junto.
   */
  const definirEquivalencia = useCallback((id, valor) => {
    setDados((atuais) => {
      const materia = atuais.materias.find((item) => item.id === id)

      if (!materia) return atuais

      const atualizada = { ...materia, alteradoEm: agora() }

      if (valor) atualizada.equivaleA = valor
      else delete atualizada.equivaleA

      let cursadas = atuais.cursadas
      const finalizada = materia.finalizada

      if (finalizada && MENCOES_QUE_APROVAM.includes(finalizada.mencao)) {
        const { marcou, ...resto } = finalizada
        const nova = disciplinaDaMateria(atualizada)

        if (marcou) cursadas = cursadas.filter((item) => item !== marcou)
        atualizada.finalizada = resto
        if (nova && !cursadas.includes(nova.id)) {
          cursadas = [...cursadas, nova.id]
          atualizada.finalizada.marcou = nova.id
        }
      }

      return {
        ...atuais,
        cursadas,
        materias: atuais.materias.map((item) =>
          item.id === id ? atualizada : item,
        ),
      }
    })
  }, [])

  /** Volta a matéria para "cursando" (e tira a marca que a finalização pôs). */
  const reabrirMateria = useCallback((id) => {
    setDados((atuais) => {
      const materia = atuais.materias.find((item) => item.id === id)

      if (!materia?.finalizada) return atuais

      const marcou = materia.finalizada.marcou
      const atualizada = { ...materia, alteradoEm: agora() }

      delete atualizada.finalizada

      return {
        ...atuais,
        cursadas: marcou
          ? atuais.cursadas.filter((item) => item !== marcou)
          : atuais.cursadas,
        materias: atuais.materias.map((item) =>
          item.id === id ? atualizada : item,
        ),
      }
    })
  }, [])

  /**
   * Resultado da importação do histórico: marca as aprovadas (sem desmarcar
   * nada) e mostra o fluxograma.
   */
  const aplicarHistorico = useCallback((ids) => {
    setDados((atuais) => ({
      ...atuais,
      cursadas: [...new Set([...atuais.cursadas, ...ids])],
      fluxogramaAtivo: true,
    }))
  }, [])

  /** Esconde o fluxograma de novo. As marcações ficam guardadas. */
  const esconderFluxograma = useCallback(() => {
    setDados((atuais) => ({
      ...atuais,
      fluxogramaAtivo: false,
      ...(atuais.progressoCurso && {
        progressoCurso: {
          ...atuais.progressoCurso,
          oculto: true,
          alteradoEm: agora(),
        },
      }),
    }))
  }, [])

  /**
   * Mostra de novo o que foi ocultado (o progresso do histórico e, se havia
   * marcações, o fluxograma), sem precisar importar o histórico outra vez.
   */
  const mostrarFluxograma = useCallback(() => {
    setDados((atuais) => ({
      ...atuais,
      fluxogramaAtivo: atuais.cursadas.length > 0 || atuais.fluxogramaAtivo,
      ...(atuais.progressoCurso && {
        progressoCurso: {
          ...atuais.progressoCurso,
          oculto: false,
          alteradoEm: agora(),
        },
      }),
    }))
  }, [])

  /** Guarda o progresso no curso lido do histórico (qualquer curso). */
  const guardarProgressoCurso = useCallback((lido) => {
    setDados((atuais) => {
      const progressoCurso = validarProgressoCurso({
        ...lido,
        oculto: false,
        alteradoEm: agora(),
      })

      return progressoCurso ? { ...atuais, progressoCurso } : atuais
    })
  }, [])

  /** Troca tudo pelo conteúdo de um backup. Devolve `false` se o arquivo não servir. */
  const importar = useCallback((conteudo) => {
    const validos = validarDados(conteudo)

    if (!validos) return false

    setDados(validos)
    return true
  }, [])

  const semestre = dados.semestre ?? semestreDaData()

  const doSemestre = useMemo(() => {
    const materias = dados.materias.filter(
      (materia) => materia.periodo === semestre,
    )
    const ids = new Set(materias.map((materia) => materia.id))

    return {
      materias,
      tarefas: dados.tarefas.filter((tarefa) => ids.has(tarefa.materiaId)),
    }
  }, [dados, semestre])

  // O semestre de hoje sempre aparece na lista, para começar um novo.
  const semestres = useMemo(
    () =>
      [
        ...new Set([
          semestreDaData(),
          semestre,
          ...dados.materias.map((materia) => materia.periodo),
        ]),
      ].sort((a, b) => (a && b ? b.localeCompare(a) : a ? -1 : 1)),
    [dados.materias, semestre],
  )

  const valor = useMemo(
    () => ({
      ...doSemestre,
      todos: dados,
      sincronizacao,
      cursadas: dados.cursadas,
      fluxogramaAtivo: dados.fluxogramaAtivo,
      progressoCurso:
        dados.progressoCurso && !dados.progressoCurso.oculto
          ? dados.progressoCurso
          : null,
      guardarProgressoCurso,
      alternarCursada,
      aplicarHistorico,
      esconderFluxograma,
      mostrarFluxograma,
      // Há progresso guardado e ocultado (dá para mostrar sem importar)
      progressoOculto: Boolean(
        dados.progressoCurso?.oculto ||
        (!dados.fluxogramaAtivo && dados.cursadas?.length),
      ),
      semestre,
      semestres,
      escolherSemestre,
      salvou,
      registrarFalta,
      definirCargaHoraria,
      definirProfessor,
      finalizarMateria,
      reabrirMateria,
      definirEquivalencia,
      ajustarNotasDaMateria,
      adicionarMateria,
      importarGrade,
      removerMateria,
      adicionarTarefa,
      alterarStatus,
      editarTarefa,
      removerTarefa,
      importar,
    }),
    [
      doSemestre,
      dados,
      sincronizacao,
      semestre,
      semestres,
      escolherSemestre,
      salvou,
      alternarCursada,
      aplicarHistorico,
      esconderFluxograma,
      mostrarFluxograma,
      guardarProgressoCurso,
      registrarFalta,
      definirCargaHoraria,
      definirProfessor,
      finalizarMateria,
      reabrirMateria,
      definirEquivalencia,
      ajustarNotasDaMateria,
      adicionarMateria,
      importarGrade,
      removerMateria,
      adicionarTarefa,
      alterarStatus,
      editarTarefa,
      removerTarefa,
      importar,
    ],
  )

  return <DadosContexto value={valor}>{children}</DadosContexto>
}

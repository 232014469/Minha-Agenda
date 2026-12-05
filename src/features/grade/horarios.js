import { limparTexto, nomeBonito } from '../materias/historico'
import { DISCIPLINAS } from '../materias/dadosFluxograma'

/**
 * Horários da UnB no SIGAA. O código "24T23" quer dizer: dias 2 e 4
 * (segunda e quarta), turno da tarde (T), 2º e 3º horários. Os dias vão de 2
 * (segunda) a 7 (sábado); M, T e N são manhã, tarde e noite. As horas de
 * cada horário são as da tabela do próprio atestado de matrícula; estas são
 * as da UnB, usadas quando o texto colado não traz a tabela.
 */
export const HORARIOS_UNB = {
  M1: ['08:00', '08:55'],
  M2: ['08:55', '09:50'],
  M3: ['10:00', '10:55'],
  M4: ['10:55', '11:50'],
  M5: ['12:00', '12:55'],
  T1: ['12:55', '13:50'],
  T2: ['14:00', '14:55'],
  T3: ['14:55', '15:50'],
  T4: ['16:00', '16:55'],
  T5: ['16:55', '17:50'],
  T6: ['18:00', '18:55'],
  N1: ['19:00', '19:50'],
  N2: ['19:50', '20:40'],
  N3: ['20:50', '21:40'],
  N4: ['21:40', '22:30'],
}

export const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
/** Dia da semana do JavaScript (0 = domingo) para o do SIGAA (2 = segunda). */
export const diaDoSigaa = (diaDaSemana) => diaDaSemana + 1

const CODIGO_DE_HORARIO = /\b([2-7]+)([MTN])([1-6]+)\b/g
const CODIGO_DE_DISCIPLINA = /^[A-Z]{3}\d{4}$/
const minutos = (hora) => {
  const [h, m] = hora.split(':').map(Number)

  return h * 60 + m
}

/**
 * Junta os pedaços de aula de cada dia em blocos contínuos (com até 10 min
 * de intervalo entre um horário e outro): `[{ dia, inicio, fim }]`, por dia
 * e hora.
 */
function juntarBlocos(pedacos) {
  const ordenados = [...pedacos].sort(
    (a, b) => a.dia - b.dia || minutos(a.inicio) - minutos(b.inicio),
  )
  const blocos = []

  for (const pedaco of ordenados) {
    const ultimo = blocos.at(-1)

    if (
      ultimo &&
      ultimo.dia === pedaco.dia &&
      minutos(pedaco.inicio) - minutos(ultimo.fim) <= 10
    ) {
      if (minutos(pedaco.fim) > minutos(ultimo.fim)) ultimo.fim = pedaco.fim
    } else {
      blocos.push({ ...pedaco })
    }
  }

  return blocos
}

/** "24T6 24N1" → [{ dia: 2, inicio: '18:00', fim: '19:50' }, { dia: 4, ... }]. */
export function horariosDoCodigo(codigo, tabela = HORARIOS_UNB) {
  const pedacos = []

  for (const [, dias, turno, numeros] of String(codigo ?? '').matchAll(
    CODIGO_DE_HORARIO,
  )) {
    for (const dia of dias) {
      for (const numero of numeros) {
        const horas = tabela[`${turno}${numero}`]

        if (horas) {
          pedacos.push({ dia: Number(dia), inicio: horas[0], fim: horas[1] })
        }
      }
    }
  }

  return juntarBlocos(pedacos)
}

/** Quantos horários de aula por semana (cada um conta 1 crédito). */
export function horariosPorSemana(codigo) {
  let total = 0

  for (const [, dias, , numeros] of String(codigo ?? '').matchAll(
    CODIGO_DE_HORARIO,
  )) {
    total += dias.length * numeros.length
  }

  return total
}

/** "Seg e Qua, 14:00–15:50" (dias com o mesmo horário ficam juntos). */
export function descreverHorarios(horarios = []) {
  const grupos = new Map()

  for (const { dia, inicio, fim } of horarios) {
    const chave = `${inicio}–${fim}`

    grupos.set(chave, [...(grupos.get(chave) ?? []), DIAS[dia - 1]])
  }

  return [...grupos]
    .map(([horas, dias]) => {
      const nomes =
        dias.length > 1
          ? `${dias.slice(0, -1).join(', ')} e ${dias.at(-1)}`
          : dias[0]

      return `${nomes}, ${horas}`
    })
    .join(' · ')
}

/** Aulas válidas de uma matéria (o que veio de fora pode estar estranho). */
export function horariosDa(materia) {
  // Matéria finalizada: as aulas acabaram, some da grade
  if (materia?.finalizada) return []

  return (Array.isArray(materia?.horarios) ? materia.horarios : []).filter(
    (aula) =>
      Number.isInteger(aula?.dia) &&
      aula.dia >= 2 &&
      aula.dia <= 7 &&
      /^\d{2}:\d{2}$/.test(aula.inicio) &&
      /^\d{2}:\d{2}$/.test(aula.fim),
  )
}

/** As aulas de um dia (Date), de todas as matérias, na ordem da hora. */
export function aulasDoDia(materias, data = new Date()) {
  const dia = diaDoSigaa(data.getDay())

  return materias
    .flatMap((materia) =>
      horariosDa(materia)
        .filter((aula) => aula.dia === dia)
        .map((aula) => ({ ...aula, materia })),
    )
    .sort((a, b) => minutos(a.inicio) - minutos(b.inicio))
}

/**
 * A tabela de horários do atestado: cada linha tem duas horas (início e fim)
 * e sete células, de domingo a sábado, com o código da disciplina ou "---".
 * Conforme o leitor de PDF, as horas vêm antes, depois ou em volta das
 * células, então tudo é lido como uma fila: a cada 2 horas e 7 células,
 * fecha uma linha. Devolve, por disciplina, os blocos de aula com as horas
 * da tabela.
 */
function lerTabela(texto) {
  const inicio = texto.search(/TABELA DE HOR[ÁA]RIOS/i)

  if (inicio < 0) return new Map()

  const fim = texto.slice(inicio).search(/ATEN[ÇC][ÃA]O|Para verificar/i)
  const trecho = texto.slice(inicio, fim < 0 ? undefined : inicio + fim)
  const pedacos = new Map()
  let horas = []
  let celulas = []

  for (const [token] of trecho.matchAll(/\d{2}:\d{2}|---|[A-Z]{3}\d{4}/g)) {
    if (token.includes(':')) horas.push(token)
    else celulas.push(token)

    if (horas.length === 2 && celulas.length === 7) {
      celulas.forEach((codigo, coluna) => {
        if (!CODIGO_DE_DISCIPLINA.test(codigo)) return

        // Coluna 0 é domingo (dia 1 no SIGAA)
        const lista = pedacos.get(codigo) ?? []

        lista.push({ dia: coluna + 1, inicio: horas[0], fim: horas[1] })
        pedacos.set(codigo, lista)
      })
      horas = []
      celulas = []
    }
  }

  const blocos = new Map()

  for (const [codigo, lista] of pedacos) {
    blocos.set(
      codigo,
      juntarBlocos(lista).filter((aula) => aula.dia >= 2),
    )
  }

  return blocos
}

/** Nome conhecido da disciplina pelo código (fluxograma do curso). */
function nomeConhecido(codigo) {
  return DISCIPLINAS.find((disciplina) => disciplina.codigo === codigo)?.nome
}

/** Linha (ou coluna) com o nome de um docente: só letras, 2 palavras ou mais. */
function ehNomeDeDocente(texto) {
  const limpo = String(texto ?? '')
    .replace(/\s*\(\d+\s*h\)\s*$/i, '')
    .trim()

  return (
    /^[A-ZÀ-Ú][A-ZÀ-Ú'. -]+$/.test(limpo) &&
    limpo.split(/\s+/).length >= 2 &&
    !/MATRICULAD|DISCIPLINA|TURMA|HOR[ÁA]RIO|DOCENTE/.test(limpo)
  )
}

const PREPOSICAO_NO_FIM = /\s(?:DE|DA|DO|DAS|DOS|E|EM|PARA|A)$/

/**
 * Lê o atestado (ou comprovante) de matrícula do SIGAA, copiado do PDF, e
 * devolve só o que o app usa — nada do nome nem da matrícula do aluno:
 * - `periodo`: "2026.2";
 * - `turmas`: `[{ codigo, nome, professor, turma, local, codigoHorario,
 *   horarios, cargaHoraria }]`.
 * Cada leitor de PDF copia as colunas numa ordem; o que não muda é a ordem
 * das turmas: a n-ésima disciplina combina com a n-ésima situação
 * ("01 MATRICULADO(A) 24T23") e o n-ésimo "Local:". Devolve `null` se o texto
 * não parece um atestado.
 */
export function lerAtestado(texto) {
  const conteudo = limparTexto(texto).replace(/\r/g, '')
  // "Período Letivo: 2026.2 (10/08/2026 ..."; em algumas cópias o valor vem
  // longe do rótulo, mas sempre seguido das datas entre parênteses
  const periodo =
    conteudo.match(/Per[íi]odo Letivo:\s*(\d{4}\.\d)/i)?.[1] ??
    conteudo.match(/\b(\d{4}\.[1-4])\s*\(\d{2}\/\d{2}\/\d{4}/)?.[1] ??
    null

  const inicio = conteudo.search(/TURMAS MATRICULADAS/i)
  const fimDaLista = conteudo.search(/TABELA DE HOR[ÁA]RIOS/i)
  const lista = conteudo.slice(
    inicio < 0 ? 0 : inicio,
    fimDaLista < 0 ? undefined : fimDaLista,
  )
  const tabela = lerTabela(conteudo)

  // Disciplinas: código no começo da linha e o nome logo depois
  const disciplinas = []
  const linhas = lista.split('\n')

  linhas.forEach((linha, indice) => {
    const achado = linha.match(/^\s*([A-Z]{3}\d{4})[ \t]+(.*)$/)

    if (!achado) return

    const colunas = achado[2].split(/\s{2,}|\s+\d{1,3}\s+MATRICULAD/i)
    let nome = colunas[0].trim()
    let continuacao = -1

    // Nome quebrado em duas linhas ("MÉTODOS DE ... DE" / "SOFTWARE"): junta
    // a próxima se for uma palavra ou duas (o professor vem com mais)
    if (PREPOSICAO_NO_FIM.test(nome)) {
      const seguinte = (
        linhas.slice(indice + 1).find((outra) => outra.trim()) ?? ''
      )
        .trim()
        .split(/\s{2,}/)[0]

      if (
        /^[A-ZÀ-Ú][A-ZÀ-Ú0-9 ]*$/.test(seguinte) &&
        seguinte.split(' ').length <= 2
      ) {
        nome = `${nome} ${seguinte}`
        continuacao = linhas.indexOf(
          linhas.slice(indice + 1).find((outra) => outra.trim()),
          indice + 1,
        )
      }
    }

    // Docentes: nas linhas logo abaixo do nome (até o "Tipo:"/"Local:" ou a
    // situação) ou, em algumas cópias, na mesma linha, depois do nome
    const docentes = colunas.slice(1).filter(ehNomeDeDocente)

    for (let outra = indice + 1; outra < linhas.length; outra += 1) {
      const texto = linhas[outra].trim()

      if (!texto || outra === continuacao) continue
      if (/^[A-Z]{3}\d{4}\b|Tipo:|Local:|MATRICULAD|^\d{1,3}\s/i.test(texto)) {
        break
      }
      docentes.push(...texto.split(/\s{2,}|,\s*/).filter(ehNomeDeDocente))
    }

    disciplinas.push({
      codigo: achado[1],
      nome,
      professor: docentes
        .map((docente) =>
          nomeBonito(docente.replace(/\s*\(\d+\s*h\)\s*$/i, '')),
        )
        .join(', '),
    })
  })

  const situacoes = [
    ...lista.matchAll(
      /(\d{1,3})\s+MATRICULAD[OA](?:\(A\))?\s+((?:[2-7]+[MTN][1-6]+\s*)+)/gi,
    ),
  ].map(([, turma, codigos]) => ({
    turma,
    codigoHorario: codigos.trim().split(/\s+/).join(' '),
  }))
  const locais = [
    ...lista.matchAll(/Local:\s*(.+?)\s*(?=\s\d{1,3}\s+MATRICULAD|\n|$)/gi),
  ].map(([, local]) => local.trim())

  // Em algumas cópias os docentes não vêm junto da disciplina, mas todos
  // mais para o fim, cada um logo acima do "Tipo:" da sua turma, na mesma
  // ordem das disciplinas
  const docentesAntesDoTipo = []

  linhas.forEach((linha, indice) => {
    if (!/^\s*Tipo:/i.test(linha)) return

    const nomes = []

    for (let acima = indice - 1; acima >= 0; acima -= 1) {
      const texto = linhas[acima].trim()

      if (!ehNomeDeDocente(texto)) break
      nomes.unshift(texto)
    }
    docentesAntesDoTipo.push(nomes)
  })

  const docentesSoltos =
    docentesAntesDoTipo.length === disciplinas.length &&
    disciplinas.every((disciplina) => !disciplina.professor)

  const turmas = disciplinas.map(({ codigo, nome, professor }, indice) => {
    const { turma = '', codigoHorario = '' } =
      situacoes.length === disciplinas.length ? situacoes[indice] : {}
    const horarios = tabela.get(codigo)?.length
      ? tabela.get(codigo)
      : horariosDoCodigo(codigoHorario)
    const creditos = horariosPorSemana(codigoHorario)

    return {
      codigo,
      nome: nomeConhecido(codigo) ?? nomeBonito(nome),
      professor: docentesSoltos
        ? docentesAntesDoTipo[indice]
            .map((docente) =>
              nomeBonito(docente.replace(/\s*\(\d+\s*h\)\s*$/i, '')),
            )
            .join(', ')
        : professor,
      turma,
      local: locais.length === disciplinas.length ? locais[indice] : '',
      codigoHorario,
      horarios,
      ...(creditos > 0 && { cargaHoraria: creditos * 15 }),
    }
  })

  if (!turmas.length) return null

  return { periodo, turmas }
}

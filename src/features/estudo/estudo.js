/**
 * Modo estudo: para quem usa o app para estudar para um concurso, um
 * vestibular ou as provas da escola, em vez de organizar entregas.
 *
 * O estado (guardado como um extra, ver estudoStore.js) tem:
 * - `objetivo`: { nome, tipo, data, banca, cargo, serie } — data da prova
 *   em "AAAA-MM-DD" (pode ficar vazia);
 * - `materias`: [{ id, nome, cor, peso (1 a 3), topicos: [{ id, nome }] }]
 *   — os tópicos são o conteúdo do edital ou da ementa, na ordem dele;
 * - `horarios`: { minutos, livres, semana } — quanto dura cada bloco, as
 *   horas livres que a pessoa pintou em cada dia da semana (0 = domingo;
 *   horas inteiras, 19 = das 19h às 20h) e, calculado delas, as horas em
 *   que um bloco começa ("19:00");
 * - `ajustes`: { "AAAA-MM-DD HH:MM": idDoTopico | "livre" } — blocos que a
 *   pessoa mudou à mão (o rodízio automático não mexe neles);
 * - `notas`: [[dia, hora, idDoTopico, nota]] — as revisões registradas,
 *   nota de 0 a 10. `hora` é a do bloco ("" se foi fora do cronograma);
 * - `tempo`: { "AAAA-MM-DD": minutos } — o tempo de estudo de cada dia,
 *   contado pelo relógio (os focos do pomodoro).
 *
 * Tudo o mais é calculado: o domínio de cada tópico (média das últimas
 * notas, as mais novas valendo mais), quando ele volta para revisão (nota
 * alta espaça mais) e o cronograma, montado pelo rodízio a partir de hoje.
 */

export const TIPOS_DE_OBJETIVO = [
  { id: 'concurso', nome: 'Concurso' },
  { id: 'vestibular', nome: 'Vestibular / Enem' },
  { id: 'escola', nome: 'Escola' },
]

export const PESOS = [
  { id: 1, nome: 'Normal' },
  { id: 2, nome: 'Importante' },
  { id: 3, nome: 'Muito importante' },
]

export const DURACOES = [30, 45, 60, 90, 120]

export const DIAS_DA_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

/**
 * Nível de domínio que a pessoa marca ao terminar um tópico (no lugar de
 * uma nota). Por dentro fica guardado de 0 a 10 (nível × 2), como as notas
 * de antes, que assim viram o nível mais próximo sem mudar nada guardado.
 * `dias`: em quanto tempo o tópico volta para revisão.
 */
export const NIVEIS = [
  { nivel: 1, nome: 'Iniciante', dias: 1 },
  { nivel: 2, nome: 'Básico', dias: 2 },
  { nivel: 3, nome: 'Intermediário', dias: 4 },
  { nivel: 4, nome: 'Avançado', dias: 7 },
  { nivel: 5, nome: 'Dominado', dias: 14 },
]

/** O valor guardado (0 a 10) de um nível. */
export const notaDoNivel = (nivel) => nivel * 2

/** O nível (1 a 5) de um valor guardado (as notas antigas também). */
export function nivelDaNota(nota) {
  return Math.min(5, Math.max(1, Math.round(nota / 2)))
}

/** O domínio (0 a 10) em nível médio, de 1 a 5, com uma casa. */
export function nivelMedio(dominio) {
  if (dominio === null || dominio === undefined) return null

  return Math.max(1, Math.round((dominio / 2) * 10) / 10)
}

/** Domínio a partir do qual o tópico conta como dominado (nível Avançado). */
export const DOMINADO = 8
/**
 * Abaixo disso (nível médio 3,5), o tópico ganha blocos de reforço mesmo
 * sem revisão vencida.
 */
const FRACO = 7
/** Quantas notas ficam guardadas (as mais antigas saem). */
export const MAXIMO_DE_NOTAS = 700
/** Quantos dias de tempo de estudo ficam guardados (os mais antigos saem). */
const MAXIMO_DE_DIAS_DE_TEMPO = 400
const MAXIMO_DE_MATERIAS = 40
const MAXIMO_DE_TOPICOS = 120
const MAXIMO_DE_BLOCOS_POR_DIA = 24
const TAMANHO_DO_NOME = 120

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/
const DIA = /^\d{4}-\d{2}-\d{2}$/
const CORES_VALIDAS = [
  'lilas',
  'amarelo',
  'verde',
  'rosa',
  'azul',
  'laranja',
  'turquesa',
  'marrom',
  'vermelho',
  'lima',
  'anil',
  'cinza',
]

export function estadoVazio() {
  return {
    objetivo: {
      nome: '',
      tipo: 'concurso',
      data: '',
      banca: '',
      cargo: '',
      serie: '',
    },
    materias: [],
    horarios: {
      minutos: 60,
      livres: [[], [], [], [], [], [], []],
      semana: [[], [], [], [], [], [], []],
    },
    ajustes: {},
    notas: [],
    tempo: {},
  }
}

/* ---------- Datas ---------- */

export function chaveDoDia(data) {
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')

  return `${data.getFullYear()}-${mes}-${dia}`
}

export function diaDe(texto) {
  const [ano, mes, dia] = String(texto ?? '')
    .split('-')
    .map(Number)

  return new Date(ano, mes - 1, dia)
}

export function somarDias(chave, dias) {
  const data = diaDe(chave)

  return chaveDoDia(
    new Date(data.getFullYear(), data.getMonth(), data.getDate() + dias),
  )
}

export function diasEntre(de, ate) {
  return Math.round((diaDe(ate) - diaDe(de)) / 86400000)
}

/** A segunda-feira da semana do dia dado. */
export function segundaDe(chave) {
  return somarDias(chave, -((diaDe(chave).getDay() + 6) % 7))
}

/* ---------- Horas livres → blocos ---------- */

/** As horas que dá para pintar na grade (das 6h à meia-noite). */
export const HORAS_DO_DIA = Array.from(
  { length: 18 },
  (_, indice) => indice + 6,
)

const paraHora = (minutos) =>
  `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`

const deHora = (texto) => {
  const [horas, minutos] = texto.split(':').map(Number)

  return horas * 60 + minutos
}

/**
 * Os blocos de um dia a partir das horas livres: cada trecho seguido de
 * horas livres é dividido em blocos de `minutos`, a partir do começo dele
 * (o que sobra no fim, menor que um bloco, fica de fora).
 */
export function blocosDasHorasLivres(horasLivres, minutos) {
  const horas = [...new Set(horasLivres)].sort((a, b) => a - b)
  const blocos = []
  let indice = 0

  while (indice < horas.length) {
    let fim = indice

    while (horas[fim + 1] === horas[fim] + 1) fim++

    const fimDoTrecho = (horas[fim] + 1) * 60

    for (
      let inicio = horas[indice] * 60;
      inicio + minutos <= fimDoTrecho;
      inicio += minutos
    ) {
      blocos.push(paraHora(inicio))
    }
    indice = fim + 1
  }

  return blocos
}

/**
 * O caminho de volta, para quem montou os blocos antes da grade: as horas
 * que cada bloco ocupa (inteiras) viram horas livres.
 */
export function horasLivresDosBlocos(blocos, minutos) {
  const horas = new Set()

  for (const bloco of blocos) {
    const inicio = deHora(bloco)

    for (
      let hora = Math.floor(inicio / 60);
      hora * 60 < inicio + minutos;
      hora++
    ) {
      if (hora < 24) horas.add(hora)
    }
  }

  return [...horas].sort((a, b) => a - b)
}

/** Horários completos (com os blocos de cada dia) a partir das horas livres. */
export function horariosDasHorasLivres(livres, minutos) {
  return {
    minutos,
    livres,
    semana: livres.map((horas) => blocosDasHorasLivres(horas, minutos)),
  }
}

/* ---------- Validação (o que vem do cofre ou de uma versão antiga) ---------- */

const texto = (valor, tamanho = TAMANHO_DO_NOME) =>
  typeof valor === 'string' ? valor.trim().slice(0, tamanho) : ''

const idValido = (valor) =>
  typeof valor === 'string' && /^[a-z0-9]{1,16}$/i.test(valor)

/** Só o que tem forma certa; o resto vira o vazio. */
export function validarEstudo(dados) {
  const vazio = estadoVazio()

  if (!dados || typeof dados !== 'object') return vazio

  const objetivo = dados.objetivo ?? {}
  const tipo = TIPOS_DE_OBJETIVO.some((opcao) => opcao.id === objetivo.tipo)
    ? objetivo.tipo
    : 'concurso'
  const materias = (Array.isArray(dados.materias) ? dados.materias : [])
    .filter((materia) => idValido(materia?.id) && texto(materia.nome))
    .slice(0, MAXIMO_DE_MATERIAS)
    .map((materia) => ({
      id: materia.id,
      nome: texto(materia.nome),
      cor: CORES_VALIDAS.includes(materia.cor) ? materia.cor : 'azul',
      peso: [1, 2, 3].includes(materia.peso) ? materia.peso : 1,
      topicos: (Array.isArray(materia.topicos) ? materia.topicos : [])
        .filter((topico) => idValido(topico?.id) && texto(topico.nome))
        .slice(0, MAXIMO_DE_TOPICOS)
        .map((topico) => ({ id: topico.id, nome: texto(topico.nome) })),
    }))
  const minutos = DURACOES.includes(dados.horarios?.minutos)
    ? dados.horarios.minutos
    : vazio.horarios.minutos
  // Horas livres pintadas; quem tinha só os blocos (antes da grade) ganha
  // as horas que os blocos ocupavam
  const livres = Array.from({ length: 7 }, (_, dia) => {
    const pintadas = dados.horarios?.livres?.[dia]

    if (Array.isArray(pintadas)) {
      return [
        ...new Set(
          pintadas.filter(
            (hora) => Number.isInteger(hora) && hora >= 0 && hora < 24,
          ),
        ),
      ].sort((a, b) => a - b)
    }

    const blocos = dados.horarios?.semana?.[dia]

    return horasLivresDosBlocos(
      (Array.isArray(blocos) ? blocos : []).filter((hora) => HORA.test(hora)),
      minutos,
    )
  })
  const semana = livres.map((horas) =>
    blocosDasHorasLivres(horas, minutos).slice(0, MAXIMO_DE_BLOCOS_POR_DIA),
  )
  const ids = new Set(
    materias.flatMap((materia) => materia.topicos.map((topico) => topico.id)),
  )
  const ajustes = {}

  for (const [chave, valor] of Object.entries(dados.ajustes ?? {})) {
    const [dia, hora] = chave.split(' ')

    if (!DIA.test(dia) || !HORA.test(hora)) continue
    if (valor === 'livre') {
      ajustes[chave] = valor
      continue
    }

    const fila = soDaMesmaMateria(
      [...new Set(filaDoAjuste(valor) ?? [])].filter((id) => ids.has(id)),
      materiasDosTopicos(materias),
    ).slice(0, MAXIMO_NA_FILA)

    if (fila.length) ajustes[chave] = fila
  }

  const notas = (Array.isArray(dados.notas) ? dados.notas : [])
    .filter(
      (nota) =>
        Array.isArray(nota) &&
        DIA.test(nota[0]) &&
        (nota[1] === '' || HORA.test(nota[1])) &&
        ids.has(nota[2]) &&
        Number.isFinite(nota[3]) &&
        nota[3] >= 0 &&
        nota[3] <= 10,
    )
    .map(([dia, hora, topico, nota]) => [
      dia,
      hora,
      topico,
      Math.round(nota * 2) / 2,
    ])
    .slice(-MAXIMO_DE_NOTAS)

  const tempo = Object.fromEntries(
    Object.entries(
      dados.tempo && typeof dados.tempo === 'object' ? dados.tempo : {},
    )
      .filter(
        ([dia, minutos]) =>
          DIA.test(dia) &&
          Number.isInteger(minutos) &&
          minutos > 0 &&
          minutos <= 24 * 60,
      )
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-MAXIMO_DE_DIAS_DE_TEMPO),
  )

  return {
    objetivo: {
      nome: texto(objetivo.nome),
      tipo,
      data: DIA.test(objetivo.data) ? objetivo.data : '',
      banca: texto(objetivo.banca),
      cargo: texto(objetivo.cargo),
      serie: texto(objetivo.serie),
    },
    materias,
    horarios: { minutos, livres, semana },
    ajustes,
    notas,
    tempo,
  }
}

export function novoId() {
  return (
    Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 6)
  )
}

/**
 * Tópicos colados de um edital ou ementa: um por linha (ou separados por
 * ";"), sem a numeração e os marcadores do começo ("1.2", "a)", "-", "•").
 */
export function topicosDoTexto(textoColado) {
  const vistos = new Set()
  const topicos = []

  for (const pedaco of String(textoColado ?? '').split(/[\n;]+/)) {
    const nome = pedaco
      .replace(/^\s*(?:[-–•*·]|\d+(?:\.\d+)*[.)]?|[a-z][).])\s+/i, '')
      .replace(/\s+/g, ' ')
      .replace(/[.;,:]+$/, '')
      .trim()
      .slice(0, TAMANHO_DO_NOME)
    const igual = nome.toLocaleLowerCase('pt-BR')

    if (nome && !vistos.has(igual)) {
      vistos.add(igual)
      topicos.push(nome)
    }
  }

  return topicos
}

/* ---------- Domínio e revisões ---------- */

/** Notas de cada tópico, da mais antiga para a mais nova. */
export function notasPorTopico(notas) {
  const mapa = new Map()

  for (const [dia, hora, topico, nota] of [...notas].sort((a, b) =>
    `${a[0]} ${a[1]}`.localeCompare(`${b[0]} ${b[1]}`),
  )) {
    if (!mapa.has(topico)) mapa.set(topico, [])
    mapa.get(topico).push({ dia, hora, nota })
  }

  return mapa
}

/** Média das últimas 3 notas, as mais novas valendo mais (3, 2, 1). */
export function dominioDe(notasDoTopico = []) {
  const ultimas = notasDoTopico.slice(-3).reverse()

  if (!ultimas.length) return null

  const pesos = [3, 2, 1]
  let soma = 0
  let total = 0

  ultimas.forEach((item, indice) => {
    soma += item.nota * pesos[indice]
    total += pesos[indice]
  })

  return Math.round((soma / total) * 10) / 10
}

/** Daqui a quantos dias o tópico volta para revisão, pela última nota. */
export function intervaloDaNota(nota) {
  return NIVEIS[nivelDaNota(nota) - 1].dias
}

/**
 * Como está cada tópico: `{ dominio, ultima, proxima, status, vencida }`.
 * status: "novo" (nunca estudado), "revisao" ou "dominado" (domínio ≥ 8).
 * `vencida`: a revisão já é para hoje (ou passou).
 */
export function situacaoDoTopico(notasDoTopico = [], hoje) {
  if (!notasDoTopico.length) {
    return {
      dominio: null,
      ultima: null,
      proxima: null,
      status: 'novo',
      vencida: false,
    }
  }

  const ultima = notasDoTopico[notasDoTopico.length - 1]
  const dominio = dominioDe(notasDoTopico)
  const proxima = somarDias(ultima.dia, intervaloDaNota(ultima.nota))

  return {
    dominio,
    ultima,
    proxima,
    status: dominio >= DOMINADO ? 'dominado' : 'revisao',
    vencida: proxima <= hoje,
  }
}

/** Todos os tópicos, com a matéria e a situação de cada um. */
export function topicosComSituacao(estado, hoje) {
  const porTopico = notasPorTopico(estado.notas)

  return estado.materias.flatMap((materia, indiceDaMateria) =>
    materia.topicos.map((topico, indice) => ({
      ...topico,
      materia,
      ordem: indiceDaMateria * 1000 + indice,
      notas: porTopico.get(topico.id) ?? [],
      ...situacaoDoTopico(porTopico.get(topico.id), hoje),
    })),
  )
}

/* ---------- Cronograma (rodízio) ---------- */

export const chaveDoBloco = (dia, hora) => `${dia} ${hora}`

/**
 * Quão urgente é estudar o tópico no dia: revisão vencida antes de tudo
 * (quanto mais atrasada e menor o domínio, mais), depois os tópicos novos
 * (matérias mais importantes primeiro, na ordem do edital) e, por fim,
 * reforço dos fracos. Tópico com domínio bom e revisão em dia fica de fora
 * (null) até a revisão vencer.
 */
function urgencia(topico, dia) {
  if (topico.status === 'novo') {
    return 500 + topico.materia.peso * 40 - topico.ordem / 10000
  }
  if (topico.proxima <= dia) {
    return (
      1000 + diasEntre(topico.proxima, dia) * 10 + (10 - topico.dominio) * 5
    )
  }
  if (topico.dominio < FRACO) {
    return (10 - topico.dominio) * topico.materia.peso * 10
  }

  return null
}

/**
 * Depois de planejar um tópico, o rodízio faz de conta que ele foi estudado
 * um nível acima do de agora (um novo, como Intermediário): assim ele só volta quando a
 * revisão vencer, e os outros têm vez.
 */
function fazDeContaQueEstudou(topico, dia) {
  // Um novo, como Intermediário; os outros, um nível acima do que estão
  const nota =
    topico.dominio === null
      ? notaDoNivel(3)
      : Math.min(10, Math.round(topico.dominio + 2))
  const notas = [...topico.notas, { dia, hora: '', nota }]

  return {
    ...topico,
    notas,
    ...situacaoDoTopico(notas, dia),
  }
}

/** Quantos tópicos cabem na fila de um bloco. */
export const MAXIMO_NA_FILA = 6

/**
 * Uma fila só tem tópicos de uma matéria (a do primeiro): outra matéria é
 * outro bloco. `materiaDe` diz a matéria de cada id de tópico.
 */
function soDaMesmaMateria(ids, materiaDe) {
  const materia = materiaDe.get(ids[0])

  return ids.filter((id) => materiaDe.get(id) === materia)
}

/** id do tópico → id da matéria. */
function materiasDosTopicos(materias) {
  return new Map(
    materias.flatMap((materia) =>
      materia.topicos.map((topico) => [topico.id, materia.id]),
    ),
  )
}

/**
 * A fila de um bloco mudado à mão: os ids dos tópicos, na ordem de estudo
 * (um ajuste antigo, de um tópico só, vira uma fila de um). "livre" e nada
 * dão null.
 */
export function filaDoAjuste(ajuste) {
  if (Array.isArray(ajuste)) return ajuste
  if (typeof ajuste === 'string' && ajuste !== 'livre') return [ajuste]
  return null
}

function tipoDoTopico(topico, dia) {
  if (topico.status === 'novo') return 'novo'
  return topico.proxima <= dia ? 'revisao' : 'reforco'
}

const IMPORTANCIA = {
  3: 'matéria muito importante',
  2: 'matéria importante',
  1: 'na ordem do edital',
}

/**
 * Por que o rodízio pôs o tópico no bloco, em palavras: `curto` (para o
 * cartão) e `longo` (para a janela do bloco).
 */
export function motivoDoTopico(topico, dia) {
  if (topico.status === 'novo') {
    return {
      curto: 'Primeiro estudo',
      longo: `Primeiro estudo · ${IMPORTANCIA[topico.materia.peso]}`,
    }
  }

  const nivel = virgula(nivelMedio(topico.dominio))

  if (topico.proxima <= dia) {
    const atraso = diasEntre(topico.proxima, dia)

    return atraso > 0
      ? {
          curto: 'Revisão atrasada',
          longo: `Revisão atrasada há ${atraso} ${atraso === 1 ? 'dia' : 'dias'}`,
        }
      : { curto: 'Revisão', longo: 'Revisão do dia' }
  }

  return {
    curto: 'Reforço',
    longo: `Reforço: nível ${nivel}, ainda baixo`,
  }
}

/**
 * Os blocos dos dias de `de` a `ate` (inclusive). Cada bloco:
 * `{ chave, dia, hora, fila, topico, materia, tipo, manual, livre, nota,
 * feito, perdido }`.
 * - `fila`: os tópicos do bloco (todos de uma matéria: outra matéria é
 *   outro bloco), na ordem de estudo, cada um
 *   `{ topico, materia, tipo, nota }` (nota só se já registrada). O rodízio
 *   põe um tópico; a pessoa pode acrescentar outros, tirar e reordenar.
 *   Cada tópico tem a sua nota e segue a sua própria revisão.
 * - `topico`, `materia` e `nota` são os do primeiro da fila; `tipo`, o do
 *   próximo tópico ainda sem nota.
 * - `feito`: todos da fila com nota.
 * - Dias que já passaram mostram o que foi registrado; bloco sem nota fica
 *   `perdido` (sem tópico: o rodízio daquele dia não é refeito).
 * - De hoje em diante, o rodízio escolhe o tópico de cada bloco, a partir
 *   de hoje (para o plano não mudar conforme a semana que se olha). Os
 *   ajustes feitos à mão valem por cima.
 * - tipo: "novo", "revisao" (venceu), "reforco" (domínio baixo) ou "feito".
 * Notas registradas fora dos horários aparecem como blocos `avulso`.
 */
export function montarCronograma(estado, { de, ate, hoje }) {
  const { semana } = estado.horarios
  let topicos = topicosComSituacao(estado, hoje)
  const porId = new Map(topicos.map((topico) => [topico.id, topico]))
  const materiaDe = materiasDosTopicos(estado.materias)

  const blocos = []
  const fim = ate > hoje ? ate : hoje
  // Matérias planejadas nos últimos dias: espalha o rodízio entre elas
  const recentes = []

  function montarBloco(base, fila) {
    const [primeiro] = fila
    const pendente = fila.find((item) => item.nota === undefined)

    return {
      ...base,
      fila,
      topico: primeiro.topico,
      materia: primeiro.materia,
      // O do próximo tópico sem nota (feito quando todos têm)
      tipo: pendente ? pendente.tipo : 'feito',
      motivo: pendente?.motivo ?? null,
      nota: primeiro.nota,
      feito: !pendente,
    }
  }

  for (let dia = de < hoje ? de : hoje; dia <= fim; dia = somarDias(dia, 1)) {
    const horas = semana[diaDe(dia).getDay()]
    const mostrar = dia >= de && dia <= ate
    const doDia = []

    for (const hora of horas) {
      const chave = chaveDoBloco(dia, hora)
      const ajuste = estado.ajustes[chave]
      // As notas deste bloco, por tópico (a mais nova de cada um)
      const notasDoBloco = new Map()

      for (const nota of estado.notas) {
        if (nota[0] === dia && nota[1] === hora && porId.has(nota[2])) {
          notasDoBloco.set(nota[2], nota[3])
        }
      }

      const base = { chave, dia, hora, manual: Boolean(ajuste) }
      // As notas deste horário, separadas por matéria (na ordem em que
      // aparecem): cada matéria é um bloco
      const registradosPorMateria = new Map()

      for (const [id, nota] of notasDoBloco) {
        const topico = porId.get(id)
        const grupo = registradosPorMateria.get(topico.materia.id) ?? []

        grupo.push({ topico, materia: topico.materia, tipo: 'feito', nota })
        registradosPorMateria.set(topico.materia.id, grupo)
      }

      // Notas de outra matéria no mesmo horário: um bloco à parte (não
      // planejado, então fora do balanço)
      const blocosAParte = (materiaDoBloco) => {
        for (const [materia, grupo] of registradosPorMateria) {
          if (materia === materiaDoBloco) continue
          doDia.push(
            montarBloco(
              { chave: `${chave} ${materia}`, dia, hora, avulso: true },
              grupo,
            ),
          )
        }
      }

      if (dia < hoje || (ajuste === 'livre' && !registradosPorMateria.size)) {
        const [primeiro] = registradosPorMateria.values()

        if (primeiro) {
          doDia.push(montarBloco(base, primeiro))
          blocosAParte(primeiro[0].materia.id)
        } else if (ajuste === 'livre') {
          doDia.push({ ...base, livre: true })
        } else {
          doDia.push({ ...base, perdido: true })
        }
        continue
      }

      // A fila: a da pessoa (à mão) ou o tópico que o rodízio escolher;
      // só tópicos de uma matéria
      let ids = soDaMesmaMateria(
        filaDoAjuste(ajuste)?.filter((id) => porId.has(id)) ?? [],
        materiaDe,
      )

      if (!ids.length && ajuste !== 'livre') {
        let melhor = null
        let melhorPontos = -Infinity

        for (const topico of topicos) {
          if (
            doDia.some((bloco) =>
              bloco.fila?.some((item) => item.topico.id === topico.id),
            )
          ) {
            continue
          }

          const pontos = urgencia(topico, dia)

          if (pontos === null) continue

          const mesmaMateriaHoje = doDia.filter(
            (bloco) => bloco.materia?.id === topico.materia.id,
          ).length
          const ultimoDoDia = doDia.findLast((bloco) => bloco.materia)
          const total =
            pontos -
            mesmaMateriaHoje * 150 -
            (ultimoDoDia?.materia.id === topico.materia.id ? 400 : 0) -
            recentes.filter((id) => id === topico.materia.id).length * 40

          if (total > melhorPontos) {
            melhor = topico
            melhorPontos = total
          }
        }
        if (melhor) ids = [melhor.id]
      }

      // Sem fila mas com nota (horário livre que teve estudo): a matéria
      // da primeira nota
      if (!ids.length && registradosPorMateria.size) {
        ids = [registradosPorMateria.values().next().value[0].topico.id]
      }

      if (!ids.length) {
        doDia.push({ ...base, livre: true, semTopico: !ajuste })
        continue
      }

      const materiaDoBloco = materiaDe.get(ids[0])

      // Tópico da mesma matéria com nota neste bloco, que saiu da fila,
      // continua aparecendo; de outra matéria, vira um bloco à parte
      for (const item of registradosPorMateria.get(materiaDoBloco) ?? []) {
        if (!ids.includes(item.topico.id)) ids.push(item.topico.id)
      }

      const fila = ids.map((id) => {
        const topico = topicos.find((item) => item.id === id)

        return {
          topico,
          materia: topico.materia,
          tipo: notasDoBloco.has(id) ? 'feito' : tipoDoTopico(topico, dia),
          motivo: notasDoBloco.has(id) ? null : motivoDoTopico(topico, dia),
          nota: notasDoBloco.get(id),
        }
      })

      doDia.push(montarBloco(base, fila))
      blocosAParte(materiaDoBloco)

      // Os da fila ainda sem nota: o rodízio faz de conta que já estudou
      for (const item of fila) {
        if (item.nota !== undefined) continue

        const estudado = fazDeContaQueEstudou(item.topico, dia)

        topicos = topicos.map((topico) =>
          topico.id === estudado.id ? estudado : topico,
        )
      }
    }

    // Notas registradas fora dos horários (pelo Quadro, por exemplo)
    for (const [diaDaNota, hora, id, nota] of estado.notas) {
      if (diaDaNota !== dia || (hora && horas.includes(hora))) continue
      if (!porId.has(id)) continue

      const topico = porId.get(id)

      doDia.push(
        montarBloco(
          {
            chave: chaveDoBloco(dia, hora || '--:--'),
            dia,
            hora,
            avulso: true,
          },
          [{ topico, materia: topico.materia, tipo: 'feito', nota }],
        ),
      )
    }

    for (const bloco of doDia) {
      if (bloco.materia && !bloco.avulso) recentes.push(bloco.materia.id)
    }
    recentes.splice(0, Math.max(0, recentes.length - 6))

    if (mostrar) blocos.push(...doDia)
  }

  return blocos
}

/**
 * Identifica um bloco entre as montagens do cronograma (a janela aberta
 * acompanha o bloco enquanto a fila e as notas mudam).
 */
export function idDoBloco(bloco) {
  return bloco.avulso ? `${bloco.chave} ${bloco.topico?.id}` : bloco.chave
}

/**
 * Quantos blocos cada matéria recebeu (só os planejados, não os livres nem
 * os à parte), da que tem mais para a que tem menos.
 */
export function blocosPorMateria(blocos) {
  const contagem = new Map()

  for (const bloco of blocos) {
    if (!bloco.materia || bloco.avulso || bloco.livre) continue

    const atual = contagem.get(bloco.materia.id) ?? {
      materia: bloco.materia,
      blocos: 0,
    }

    atual.blocos += 1
    contagem.set(bloco.materia.id, atual)
  }

  return [...contagem.values()].sort((a, b) => b.blocos - a.blocos)
}

/** Os blocos de um dia (para a tela do dia e o balanço). */
export function blocosDoDia(blocos, dia) {
  return blocos.filter((bloco) => bloco.dia === dia)
}

/**
 * Balanço de um dia que já passou, como o das entregas: "tudo" (todos os
 * blocos com nota), "faltou" (ficou algum) ou "bravo" (menos da metade).
 * Dia sem blocos planejados não tem balanço.
 */
export function balancoDoEstudo(blocos, dia, hoje) {
  if (dia > hoje) return null

  const planejados = blocos.filter(
    (bloco) => bloco.dia === dia && !bloco.livre && !bloco.avulso,
  )

  if (!planejados.length) return null

  const feitos = planejados.filter((bloco) => bloco.feito).length

  if (feitos === planejados.length) return 'tudo'
  if (dia === hoje) return null
  return feitos * 2 < planejados.length ? 'bravo' : 'faltou'
}

/* ---------- Mudanças no estado (devolvem um estado novo) ---------- */

/**
 * Registra (ou troca) a nota de um tópico num bloco; `hora` vazia = fora
 * do cronograma. Cada tópico da fila do bloco tem a sua nota.
 */
export function registrarNota(estado, { dia, hora = '', topico, nota }) {
  const valor = Math.round(Math.min(10, Math.max(0, Number(nota))) * 2) / 2
  const outras = estado.notas.filter(
    (item) => !(item[0] === dia && item[1] === hora && item[2] === topico),
  )

  return {
    ...estado,
    notas: [...outras, [dia, hora, topico, valor]].slice(-MAXIMO_DE_NOTAS),
  }
}

export function apagarNota(estado, { dia, hora = '', topico }) {
  return {
    ...estado,
    notas: estado.notas.filter(
      (item) => !(item[0] === dia && item[1] === hora && item[2] === topico),
    ),
  }
}

/**
 * Muda um bloco à mão: a fila de tópicos (ids, na ordem; um id sozinho
 * também serve), "livre" ou null (volta ao automático). Fila vazia deixa o
 * bloco livre.
 */
export function ajustarBloco(estado, chave, valor) {
  const ajustes = { ...estado.ajustes }

  if (Array.isArray(valor)) {
    const fila = soDaMesmaMateria(
      [...new Set(valor)],
      materiasDosTopicos(estado.materias),
    ).slice(0, MAXIMO_NA_FILA)

    ajustes[chave] = fila.length ? fila : 'livre'
  } else if (valor) {
    ajustes[chave] = valor === 'livre' ? valor : [valor]
  } else {
    delete ajustes[chave]
  }

  return { ...estado, ajustes }
}

/** Tira tópicos das filas dos blocos (fila que esvazia volta ao automático). */
function tirarDasFilas(ajustes, ids) {
  const novos = {}

  for (const [chave, valor] of Object.entries(ajustes)) {
    const fila = filaDoAjuste(valor)

    if (!fila) {
      novos[chave] = valor
      continue
    }

    const resto = fila.filter((id) => !ids.has(id))

    if (resto.length) novos[chave] = resto
  }

  return novos
}

/** Soma minutos de estudo (contados pelo relógio) ao dia. */
export function somarTempo(estado, dia, minutos) {
  if (!(minutos > 0)) return estado

  return {
    ...estado,
    tempo: {
      ...estado.tempo,
      [dia]: Math.min(24 * 60, (estado.tempo[dia] ?? 0) + Math.round(minutos)),
    },
  }
}

/** Tira a matéria (com tópicos, notas e ajustes dela). */
export function apagarMateria(estado, id) {
  const materia = estado.materias.find((item) => item.id === id)
  const ids = new Set(materia?.topicos.map((topico) => topico.id))

  return {
    ...estado,
    materias: estado.materias.filter((item) => item.id !== id),
    notas: estado.notas.filter((nota) => !ids.has(nota[2])),
    ajustes: tirarDasFilas(estado.ajustes, ids),
  }
}

/** Tira um tópico (e as notas e ajustes dele). */
export function apagarTopico(estado, idDoTopico) {
  return {
    ...estado,
    materias: estado.materias.map((materia) => ({
      ...materia,
      topicos: materia.topicos.filter((topico) => topico.id !== idDoTopico),
    })),
    notas: estado.notas.filter((nota) => nota[2] !== idDoTopico),
    ajustes: tirarDasFilas(estado.ajustes, new Set([idDoTopico])),
  }
}

/* ---------- Desempenho (relatório) ---------- */

/** Porcentagem inteira (0 quando não há base). */
export const porcento = (parte, todo) =>
  todo ? Math.round((parte / todo) * 100) : 0

/**
 * O andamento de um conjunto de tópicos (todos, ou os de uma matéria):
 * - `total`, `novos` (a estudar), `revisao`, `dominados`;
 * - `estudados`: com pelo menos uma nota;
 * - `revisados`: estudados e revisados depois (duas notas ou mais);
 * - `soUmaVez`: estudados uma vez só, ainda sem revisão;
 * - `vencidos`: com a revisão para hoje ou atrasada;
 * - `dominio`: média do domínio dos estudados (0 a 10) e `nivel`, o mesmo
 *   em nível médio (1 a 5);
 * - `porNivel`: quantos estudados estão em cada nível, do 1 ao 5.
 */
export function andamentoDoConteudo(topicos) {
  const estudados = topicos.filter((topico) => topico.status !== 'novo')
  const revisados = estudados.filter((topico) => topico.notas.length >= 2)

  return {
    total: topicos.length,
    novos: topicos.length - estudados.length,
    revisao: topicos.filter((topico) => topico.status === 'revisao').length,
    dominados: topicos.filter((topico) => topico.status === 'dominado').length,
    estudados: estudados.length,
    revisados: revisados.length,
    soUmaVez: estudados.length - revisados.length,
    vencidos: estudados.filter((topico) => topico.vencida).length,
    dominio: media(estudados.map((topico) => topico.dominio)),
    nivel: nivelMedio(media(estudados.map((topico) => topico.dominio))),
    // Quantos tópicos estudados estão em cada nível (1 a 5)
    porNivel: NIVEIS.map(
      ({ nivel }) =>
        estudados.filter((topico) => nivelDaNota(topico.dominio) === nivel)
          .length,
    ),
  }
}

const media = (valores) =>
  valores.length
    ? Math.round(
        (valores.reduce((soma, valor) => soma + valor, 0) / valores.length) *
          10,
      ) / 10
    : null

/**
 * Para a aba Acompanhamento:
 * - `geral`: { media, notas, estudados, topicos, dominados };
 * - `conteudo`: o andamento de todo o conteúdo (ver andamentoDoConteudo);
 * - `porMateria`: [{ materia, topicos, andamento, dominio (média dos
 *   tópicos já estudados), estudados, dominados, total, notas }];
 * - `fracos`: os tópicos estudados de menor domínio (até 6);
 * - `vencidas`: tópicos com revisão para hoje ou atrasada;
 * - `semanas`: as últimas 8 semanas (de segunda), com a média das notas,
 *   quantas foram e os minutos de estudo, da mais antiga para a mais nova;
 * - `tempo`: { hoje, semana, total } — minutos de estudo pelo relógio;
 * - `historico`: as notas, da mais nova para a mais antiga, cada uma com o
 *   `tipo` ("estudo", a primeira do tópico, ou "revisao").
 * Em `geral`, `estudos` são as primeiras notas dos tópicos e `revisoes`, as
 * outras.
 */
export function desempenhoDoEstudo(estado, hoje) {
  const topicos = topicosComSituacao(estado, hoje)
  const estudados = topicos.filter((topico) => topico.status !== 'novo')
  const porId = new Map(topicos.map((topico) => [topico.id, topico]))

  const porMateria = estado.materias.map((materia) => {
    const daMateria = topicos.filter(
      (topico) => topico.materia.id === materia.id,
    )
    const comNota = daMateria.filter((topico) => topico.status !== 'novo')

    return {
      materia,
      topicos: daMateria,
      andamento: andamentoDoConteudo(daMateria),
      dominio: media(comNota.map((topico) => topico.dominio)),
      estudados: comNota.length,
      dominados: daMateria.filter((topico) => topico.status === 'dominado')
        .length,
      total: daMateria.length,
      notas: comNota.reduce((soma, topico) => soma + topico.notas.length, 0),
    }
  })

  const segundaDeHoje = segundaDe(hoje)
  const semanas = Array.from({ length: 8 }, (_, indice) => {
    const inicio = somarDias(segundaDeHoje, (indice - 7) * 7)
    const fim = somarDias(inicio, 6)
    const daSemana = estado.notas.filter(
      (nota) => nota[0] >= inicio && nota[0] <= fim,
    )

    let minutos = 0

    for (const [dia, valor] of Object.entries(estado.tempo)) {
      if (dia >= inicio && dia <= fim) minutos += valor
    }

    return {
      inicio,
      media: media(daSemana.map((nota) => nota[3])),
      nivel: nivelMedio(media(daSemana.map((nota) => nota[3]))),
      quantas: daSemana.length,
      minutos,
    }
  })
  const totalDeMinutos = Object.values(estado.tempo).reduce(
    (soma, valor) => soma + valor,
    0,
  )

  return {
    conteudo: andamentoDoConteudo(topicos),
    geral: {
      media: media(estado.notas.map((nota) => nota[3])),
      nivel: nivelMedio(media(estado.notas.map((nota) => nota[3]))),
      notas: estado.notas.length,
      estudos: estudados.length,
      revisoes: estado.notas.length - estudados.length,
      estudados: estudados.length,
      topicos: topicos.length,
      dominados: topicos.filter((topico) => topico.status === 'dominado')
        .length,
    },
    porMateria,
    fracos: [...estudados]
      .filter((topico) => topico.dominio < DOMINADO)
      .sort((a, b) => a.dominio - b.dominio || a.ordem - b.ordem)
      .slice(0, 6),
    vencidas: estudados
      .filter((topico) => topico.vencida)
      .sort((a, b) => a.proxima.localeCompare(b.proxima)),
    semanas,
    tempo: {
      hoje: estado.tempo[hoje] ?? 0,
      semana: semanas[semanas.length - 1].minutos,
      total: totalDeMinutos,
    },
    historico: historicoDasNotas(estado.notas, porId),
  }
}

/**
 * As notas, da mais nova para a mais antiga, cada uma com o `tipo`: a
 * primeira nota de um tópico é o "estudo"; só as seguintes são "revisao"
 * (não se revisa o que ainda não foi estudado).
 */
function historicoDasNotas(notas, porId) {
  const vistos = new Set()
  const emOrdem = [...notas]
    .sort((a, b) => `${a[0]} ${a[1]}`.localeCompare(`${b[0]} ${b[1]}`))
    .map(([dia, hora, id, nota]) => {
      const tipo = vistos.has(id) ? 'revisao' : 'estudo'

      vistos.add(id)

      return { dia, hora, nota, tipo, topico: porId.get(id) }
    })

  return emOrdem.reverse()
}

const virgula = (numero) =>
  numero === null ? '—' : String(numero).replace('.', ',')

/** 45 → "45 min"; 120 → "2 h"; 135 → "2 h 15". */
export function textoDoTempo(minutos) {
  if (minutos < 60) return `${minutos} min`

  const resto = minutos % 60

  return `${Math.floor(minutos / 60)} h${resto ? ` ${String(resto).padStart(2, '0')}` : ''}`
}

/** O relatório em texto, para copiar e colar. */
export function textoDoDesempenho(estado, hoje) {
  const { conteudo, geral, porMateria, fracos, tempo } = desempenhoDoEstudo(
    estado,
    hoje,
  )
  const linhas = [
    `Acompanhamento${estado.objetivo.nome ? ` — ${estado.objetivo.nome}` : ''}`,
    `Nível médio: ${virgula(geral.nivel)} de 5 (${geral.estudos} ${geral.estudos === 1 ? 'estudo' : 'estudos'} e ${geral.revisoes} ${geral.revisoes === 1 ? 'revisão' : 'revisões'})`,
    `Conteúdo estudado: ${porcento(conteudo.estudados, conteudo.total)}% (${conteudo.estudados} de ${conteudo.total} tópicos; ${conteudo.dominados} ${conteudo.dominados === 1 ? 'dominado' : 'dominados'})`,
    `Revisado: ${porcento(conteudo.revisados, conteudo.estudados)}% do que foi estudado (${conteudo.revisados} de ${conteudo.estudados} tópicos)`,
    `Tempo de estudo: ${textoDoTempo(tempo.semana)} nesta semana, ${textoDoTempo(tempo.total)} no total`,
    '',
    'Por matéria:',
    ...porMateria.map(
      (item) =>
        `- ${item.materia.nome}: ${porcento(item.andamento.estudados, item.andamento.total)}% estudado, ${porcento(item.andamento.revisados, item.andamento.estudados)}% revisado, nível ${virgula(nivelMedio(item.dominio))}`,
    ),
  ]

  if (fracos.length) {
    linhas.push(
      '',
      'Pontos fracos:',
      ...fracos.map(
        (topico) =>
          `- ${topico.nome} (${topico.materia.nome}): ${NIVEIS[nivelDaNota(topico.dominio) - 1].nome}`,
      ),
    )
  }

  return linhas.join('\n')
}

/** Quantos dias faltam para a prova (null sem data; negativo se passou). */
export function diasParaAProva(estado, hoje) {
  return estado.objetivo.data ? diasEntre(hoje, estado.objetivo.data) : null
}

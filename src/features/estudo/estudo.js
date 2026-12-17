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
 * - `ajustes`: { "AAAA-MM-DD": idDaMateria | "livre" } — dias em que a
 *   pessoa escolheu à mão a matéria (ou deixou livre); o rodízio não mexe;
 * - `notas`: [[dia, hora, idDoTopico, nota]] — estudos e revisões
 *   concluídos, com o nível de domínio (guardado de 0 a 10, nível × 2).
 *   `hora` é a do período ("" se foi fora do cronograma);
 * - `parciais`: [[dia, hora, idDoTopico]] — partes estudadas de um tópico
 *   ainda não concluído (ele fica "em estudo", sem nível);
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
/** Quantas partes estudadas (de tópicos em estudo) ficam guardadas. */
const MAXIMO_DE_PARTES = 400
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
    parciais: [],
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
  const materiaDoTopico = new Map(
    materias.flatMap((materia) =>
      materia.topicos.map((topico) => [topico.id, materia.id]),
    ),
  )
  const idsDasMaterias = new Set(materias.map((materia) => materia.id))
  const ajustes = {}
  const antigos = {}

  for (const [chave, valor] of Object.entries(dados.ajustes ?? {})) {
    const [dia, hora] = chave.split(' ')

    if (!DIA.test(dia)) continue
    if (hora === undefined) {
      // O dia: a matéria escolhida ou "livre"
      if (valor === 'livre' || idsDasMaterias.has(valor)) ajustes[dia] = valor
    } else if (HORA.test(hora) && valor !== 'livre') {
      // Antes era por bloco (uma fila de tópicos): vira a matéria do dia,
      // a do primeiro tópico do primeiro bloco mudado
      const [primeiro] = Array.isArray(valor) ? valor : [valor]
      const materia = materiaDoTopico.get(primeiro)

      if (materia && !(dia in antigos)) antigos[dia] = materia
    }
  }
  for (const [dia, materia] of Object.entries(antigos)) {
    if (!(dia in ajustes)) ajustes[dia] = materia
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

  const parciais = (Array.isArray(dados.parciais) ? dados.parciais : [])
    .filter(
      (parte) =>
        Array.isArray(parte) &&
        DIA.test(parte[0]) &&
        (parte[1] === '' || HORA.test(parte[1])) &&
        ids.has(parte[2]),
    )
    .map(([dia, hora, topico]) => [dia, hora, topico])
    .slice(-MAXIMO_DE_PARTES)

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
    parciais,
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
 * status: "novo" (nunca estudado), "emEstudo" (começado, sem concluir: não
 * tem nível ainda), "revisao" ou "dominado" (Avançado ou mais).
 * `vencida`: a revisão já é para hoje (ou passou).
 */
export function situacaoDoTopico(notasDoTopico = [], hoje, emEstudo = false) {
  if (!notasDoTopico.length) {
    return {
      dominio: null,
      ultima: null,
      proxima: null,
      status: emEstudo ? 'emEstudo' : 'novo',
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
  const partes = new Map()

  for (const [dia, hora, id] of estado.parciais) {
    if (!partes.has(id)) partes.set(id, [])
    partes.get(id).push({ dia, hora })
  }

  return estado.materias.flatMap((materia, indiceDaMateria) =>
    materia.topicos.map((topico, indice) => ({
      ...topico,
      materia,
      ordem: indiceDaMateria * 1000 + indice,
      notas: porTopico.get(topico.id) ?? [],
      partes: partes.get(topico.id) ?? [],
      ...situacaoDoTopico(
        porTopico.get(topico.id),
        hoje,
        partes.has(topico.id),
      ),
    })),
  )
}

/* ---------- Cronograma (rodízio por dia) ---------- */

export const chaveDoBloco = (dia, hora) => `${dia} ${hora}`

/**
 * Depois de planejar um tópico, o rodízio faz de conta que ele foi estudado
 * um nível acima do de agora (um novo ou em estudo, como Intermediário):
 * assim ele só volta quando a revisão vencer, e os outros têm vez.
 */
function fazDeContaQueEstudou(topico, dia) {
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

/**
 * O que há para fazer com o tópico no dia: "revisao" (venceu), "continuar"
 * (em estudo, começado e não terminado), "novo" (primeiro estudo) ou
 * "reforco" (nível ainda baixo). null: nada por agora (nível bom e revisão
 * em dia).
 */
export function tipoDoTopico(topico, dia) {
  if (topico.status === 'emEstudo') return 'continuar'
  if (topico.status === 'novo') return 'novo'
  if (topico.proxima <= dia) return 'revisao'
  if (topico.dominio < FRACO) return 'reforco'
  return null
}

const IMPORTANCIA = {
  3: 'matéria muito importante',
  2: 'matéria importante',
  1: 'na ordem do edital',
}

/**
 * Por que o tópico é sugerido, em palavras: `curto` (para o cartão) e
 * `longo` (para a janela).
 */
export function motivoDoTopico(topico, dia) {
  const tipo = tipoDoTopico(topico, dia)

  if (tipo === 'continuar') {
    return { curto: 'Continuar', longo: 'Em estudo: continuar de onde parou' }
  }
  if (tipo === 'novo') {
    return {
      curto: 'Primeiro estudo',
      longo: `Primeiro estudo · ${IMPORTANCIA[topico.materia.peso]}`,
    }
  }
  if (tipo === 'revisao') {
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
    longo: `Reforço: nível ${virgula(nivelMedio(topico.dominio))}, ainda baixo`,
  }
}

/**
 * Ordem das sugestões dentro da matéria do dia: revisões vencidas (as mais
 * atrasadas e de nível mais baixo primeiro), o que está em estudo, os
 * tópicos novos na ordem do edital e, por fim, reforço dos de nível baixo.
 */
function prioridadeNaMateria(topico, dia) {
  const tipo = tipoDoTopico(topico, dia)

  if (tipo === 'revisao') {
    return 4000 + diasEntre(topico.proxima, dia) * 10 + (10 - topico.dominio)
  }
  if (tipo === 'continuar') return 3000 - topico.ordem / 1000
  if (tipo === 'novo') return 2000 - topico.ordem / 1000
  if (tipo === 'reforco') return 1000 + (10 - topico.dominio) * 10
  return null
}

/** Os tópicos sugeridos da matéria no dia, na ordem, até `quantos`. */
function sugestoesDaMateria(topicos, materia, dia, quantos, fora) {
  return topicos
    .filter((topico) => topico.materia.id === materia && !fora.has(topico.id))
    .map((topico) => ({ topico, pontos: prioridadeNaMateria(topico, dia) }))
    .filter((item) => item.pontos !== null)
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, quantos)
    .map(({ topico }) => ({
      topico,
      materia: topico.materia,
      tipo: tipoDoTopico(topico, dia),
      motivo: motivoDoTopico(topico, dia),
    }))
}

/** Dias sem estudar contam até este limite (para uma matéria nunca vista). */
const DIAS_SEM_ESTUDAR = 14

/**
 * Quanto a matéria "pede" para ser a do dia, e por quê: revisões vencidas
 * (e quão atrasadas), tópico em estudo para continuar, dias sem estudar a
 * matéria, a importância dela no edital, tópicos novos e de nível baixo.
 * null: nada a fazer nela por agora.
 */
function pontosDaMateria(materia, topicos, dia, ultimaVez) {
  const conta = { vencidas: 0, atraso: 0, continuar: null, novos: 0, fracos: 0 }

  for (const topico of topicos) {
    if (topico.materia.id !== materia.id) continue

    const tipo = tipoDoTopico(topico, dia)

    if (tipo === 'revisao') {
      conta.vencidas += 1
      conta.atraso += diasEntre(topico.proxima, dia)
    } else if (tipo === 'continuar') {
      conta.continuar ??= topico
    } else if (tipo === 'novo') {
      conta.novos += 1
    } else if (tipo === 'reforco') {
      conta.fracos += 1
    }
  }

  if (!conta.vencidas && !conta.continuar && !conta.novos && !conta.fracos) {
    return null
  }

  const semEstudar = ultimaVez
    ? Math.min(DIAS_SEM_ESTUDAR, diasEntre(ultimaVez, dia))
    : DIAS_SEM_ESTUDAR

  return {
    ...conta,
    semEstudar,
    nunca: !ultimaVez,
    pontos:
      conta.vencidas * 120 +
      Math.min(conta.atraso, 60) * 5 +
      (conta.continuar ? 150 : 0) +
      Math.min(conta.novos, 5) * 12 +
      conta.fracos * 15 +
      materia.peso * 60 +
      semEstudar * 25,
  }
}

/** Por que a matéria foi a escolhida para o dia, em palavras. */
function motivoDaMateria(info, materia) {
  const partes = []

  if (info.vencidas) {
    partes.push(
      `${info.vencidas} ${info.vencidas === 1 ? 'revisão vencida' : 'revisões vencidas'}`,
    )
  }
  if (info.continuar) partes.push(`continuar ${info.continuar.nome}`)
  if (info.nunca) partes.push('ainda não estudada')
  else if (info.semEstudar >= 2) {
    partes.push(`${info.semEstudar} dias sem estudar`)
  }
  if (materia.peso > 1) partes.push(IMPORTANCIA[materia.peso])
  if (!partes.length) partes.push('próximos tópicos do edital')

  return { curto: partes[0], longo: partes.join(' · ') }
}

const somarMinutos = (hora, minutos) => paraHora(deHora(hora) + minutos)

/**
 * Os períodos de um dia: blocos seguidos viram um período só ("19:00" e
 * "20:00", de 1 h, são das 19:00 às 21:00).
 */
export function periodosDoDia(horas, minutos) {
  const periodos = []

  for (const hora of horas) {
    const ultimo = periodos[periodos.length - 1]

    if (ultimo && ultimo.fim === hora) {
      ultimo.fim = somarMinutos(hora, minutos)
      ultimo.blocos += 1
    } else {
      periodos.push({
        inicio: hora,
        fim: somarMinutos(hora, minutos),
        blocos: 1,
      })
    }
  }

  return periodos
}

/**
 * O cronograma dos dias de `de` a `ate` (inclusive), em períodos de estudo.
 * Cada dia de estudo é de UMA matéria (com pouco tempo, não dá para
 * espalhar): todos os períodos do dia são dela. Cada período:
 * `{ chave, dia, inicio, fim, blocos, materia, motivo, manual, sugestoes,
 * registros, feito, livre, perdido, avulso }`.
 * - `sugestoes`: por onde seguir na matéria, na ordem (revisões vencidas,
 *   o que está em estudo, os próximos do edital, reforço), cada uma
 *   `{ topico, materia, tipo, motivo }`; uma por bloco do período.
 * - `registros`: o que a pessoa estudou no período, cada um
 *   `{ topico, materia, tipo: "concluido" | "parcial", nota, hora }`.
 * - `feito`: com algum registro. `motivo`: por que a matéria do dia.
 * - De hoje em diante a matéria vem do ajuste do dia (à mão), do que já foi
 *   registrado hoje ou do rodízio; dias que passaram mostram os registros
 *   (sem nada, o período fica `perdido`).
 * Registros fora dos horários aparecem num período `avulso` do dia.
 */
export function montarCronograma(estado, { de, ate, hoje }) {
  const { semana, minutos } = estado.horarios
  let topicos = topicosComSituacao(estado, hoje)
  const porId = new Map(topicos.map((topico) => [topico.id, topico]))
  const materiaPorId = new Map(
    estado.materias.map((materia) => [materia.id, materia]),
  )

  // Os registros de cada dia (estudos concluídos e partes)
  const registrosPorDia = new Map()
  const registrar = (dia, item) => {
    if (!registrosPorDia.has(dia)) registrosPorDia.set(dia, [])
    registrosPorDia.get(dia).push(item)
  }

  for (const [dia, hora, id, nota] of estado.notas) {
    const topico = porId.get(id)

    if (topico) {
      registrar(dia, {
        topico,
        materia: topico.materia,
        tipo: 'concluido',
        nota,
        hora,
      })
    }
  }
  for (const [dia, hora, id] of estado.parciais) {
    const topico = porId.get(id)

    if (topico) {
      registrar(dia, { topico, materia: topico.materia, tipo: 'parcial', hora })
    }
  }

  // A última vez (antes de hoje) que cada matéria teve estudo
  const ultimaVez = new Map()

  for (const [dia, itens] of registrosPorDia) {
    if (dia >= hoje) continue
    for (const item of itens) {
      const anterior = ultimaVez.get(item.materia.id)

      if (!anterior || dia > anterior) ultimaVez.set(item.materia.id, dia)
    }
  }

  const resultado = []
  const fim = ate > hoje ? ate : hoje

  for (let dia = de < hoje ? de : hoje; dia <= fim; dia = somarDias(dia, 1)) {
    const periodos = periodosDoDia(semana[diaDe(dia).getDay()], minutos)
    const registros = registrosPorDia.get(dia) ?? []
    const ajuste = estado.ajustes[dia]
    const doPeriodo = (periodo) =>
      registros.filter(
        (item) =>
          item.hora && item.hora >= periodo.inicio && item.hora < periodo.fim,
      )
    const base = (periodo) => ({
      chave: chaveDoBloco(dia, periodo.inicio),
      dia,
      inicio: periodo.inicio,
      fim: periodo.fim,
      hora: periodo.inicio,
      blocos: periodo.blocos,
      sugestoes: [],
      registros: doPeriodo(periodo),
    })
    const doDia = []

    if (dia < hoje || ajuste === 'livre') {
      for (const periodo of periodos) {
        const item = base(periodo)

        if (item.registros.length) {
          doDia.push({
            ...item,
            materia: item.registros[0].materia,
            feito: true,
          })
        } else if (ajuste === 'livre') {
          doDia.push({ ...item, livre: true, manual: true })
        } else {
          doDia.push({ ...item, perdido: true })
        }
      }
    } else if (periodos.length) {
      // A matéria do dia: a escolhida à mão, a que já teve estudo hoje ou
      // a do rodízio
      const registrosNosPeriodos = registros.filter((item) =>
        periodos.some((periodo) => doPeriodo(periodo).includes(item)),
      )
      let materia = null
      let motivo = null
      let manual = false

      if (ajuste && materiaPorId.has(ajuste)) {
        materia = materiaPorId.get(ajuste)
        manual = true
        motivo = {
          curto: 'Escolhida por você',
          longo: 'Escolhida por você para este dia',
        }
      } else if (registrosNosPeriodos.length) {
        materia = registrosNosPeriodos[0].materia
        motivo = {
          curto: 'Já começou hoje',
          longo: 'Você já registrou estudo dela hoje',
        }
      } else {
        let melhor = null

        for (const candidata of estado.materias) {
          const info = pontosDaMateria(
            candidata,
            topicos,
            dia,
            ultimaVez.get(candidata.id),
          )

          if (info && (!melhor || info.pontos > melhor.info.pontos)) {
            melhor = { materia: candidata, info }
          }
        }
        if (melhor) {
          materia = melhor.materia
          motivo = motivoDaMateria(melhor.info, melhor.materia)
        }
      }

      if (!materia) {
        for (const periodo of periodos) {
          doDia.push({ ...base(periodo), livre: true, semTopico: true })
        }
      } else {
        const concluidosHoje = new Set(
          registros
            .filter((item) => item.tipo === 'concluido')
            .map((item) => item.topico.id),
        )
        const totalDeBlocos = periodos.reduce(
          (soma, periodo) => soma + periodo.blocos,
          0,
        )
        const sugestoes = sugestoesDaMateria(
          topicos,
          materia.id,
          dia,
          totalDeBlocos,
          concluidosHoje,
        )
        let proxima = 0

        for (const periodo of periodos) {
          const item = base(periodo)

          doDia.push({
            ...item,
            materia,
            motivo,
            manual,
            sugestoes: sugestoes.slice(proxima, proxima + periodo.blocos),
            feito: item.registros.length > 0,
          })
          proxima += periodo.blocos
        }

        // O rodízio faz de conta que as sugestões foram estudadas
        for (const sugestao of sugestoes) {
          const estudado = fazDeContaQueEstudou(sugestao.topico, dia)

          topicos = topicos.map((topico) =>
            topico.id === estudado.id ? estudado : topico,
          )
        }
        ultimaVez.set(materia.id, dia)
      }
    }

    // Registros fora dos horários do dia (pelo Quadro, por exemplo)
    const soltos = registros.filter(
      (item) => !periodos.some((periodo) => doPeriodo(periodo).includes(item)),
    )

    if (soltos.length) {
      doDia.push({
        chave: `${dia} avulso`,
        dia,
        inicio: '',
        fim: '',
        hora: '',
        blocos: 0,
        sugestoes: [],
        registros: soltos,
        materia: soltos[0].materia,
        feito: true,
        avulso: true,
      })
    }

    if (dia >= de && dia <= ate) resultado.push(...doDia)
  }

  return resultado
}

/** Identifica um período entre as montagens do cronograma. */
export function idDoBloco(periodo) {
  return periodo.chave
}

/**
 * Em quantos dias cada matéria aparece (só os planejados, não os livres nem
 * os avulsos), da que tem mais para a que tem menos.
 */
export function diasPorMateria(periodos) {
  const contagem = new Map()

  for (const periodo of periodos) {
    if (!periodo.materia || periodo.avulso || periodo.livre) continue

    const atual = contagem.get(periodo.materia.id) ?? {
      materia: periodo.materia,
      dias: new Set(),
    }

    atual.dias.add(periodo.dia)
    contagem.set(periodo.materia.id, atual)
  }

  return [...contagem.values()]
    .map((item) => ({ materia: item.materia, dias: item.dias.size }))
    .sort((a, b) => b.dias - a.dias)
}

/**
 * Balanço de um dia que já passou, como o das entregas: "tudo" (todos os
 * períodos com estudo registrado), "faltou" (ficou algum) ou "bravo"
 * (menos da metade). Dia sem períodos planejados não tem balanço.
 */
export function balancoDoEstudo(periodos, dia, hoje) {
  if (dia > hoje) return null

  const planejados = periodos.filter(
    (periodo) => periodo.dia === dia && !periodo.livre && !periodo.avulso,
  )

  if (!planejados.length) return null

  const feitos = planejados.filter((periodo) => periodo.feito).length

  if (feitos === planejados.length) return 'tudo'
  if (dia === hoje) return null
  return feitos * 2 < planejados.length ? 'bravo' : 'faltou'
}

/* ---------- Mudanças no estado (devolvem um estado novo) ---------- */

/**
 * Registra que a pessoa terminou o estudo (ou a revisão) do tópico, com o
 * nível de domínio (guardado como nota, nível × 2); `hora` é a do período
 * ("" se foi fora do cronograma). Tira uma "parte" registrada no mesmo
 * período, que agora foi concluída.
 */
export function registrarNota(estado, { dia, hora = '', topico, nota }) {
  const valor = Math.round(Math.min(10, Math.max(0, Number(nota))) * 2) / 2
  const mesmo = (item) =>
    item[0] === dia && item[1] === hora && item[2] === topico

  return {
    ...estado,
    notas: [
      ...estado.notas.filter((item) => !mesmo(item)),
      [dia, hora, topico, valor],
    ].slice(-MAXIMO_DE_NOTAS),
    parciais: estado.parciais.filter((item) => !mesmo(item)),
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
 * Registra que a pessoa estudou uma parte do tópico, sem terminar: ele fica
 * "em estudo" (sem nível, que só existe depois de concluído) e é o primeiro
 * sugerido na próxima vez da matéria.
 */
export function registrarParte(estado, { dia, hora = '', topico }) {
  const mesmo = (item) =>
    item[0] === dia && item[1] === hora && item[2] === topico

  return {
    ...estado,
    parciais: [
      ...estado.parciais.filter((item) => !mesmo(item)),
      [dia, hora, topico],
    ].slice(-MAXIMO_DE_PARTES),
  }
}

export function apagarParte(estado, { dia, hora = '', topico }) {
  return {
    ...estado,
    parciais: estado.parciais.filter(
      (item) => !(item[0] === dia && item[1] === hora && item[2] === topico),
    ),
  }
}

/**
 * Muda à mão a matéria de um dia: o id da matéria, "livre" (dia sem
 * estudo) ou null (volta ao rodízio automático).
 */
export function ajustarDia(estado, dia, valor) {
  const ajustes = { ...estado.ajustes }

  if (valor) ajustes[dia] = valor
  else delete ajustes[dia]

  return { ...estado, ajustes }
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

/** Tira a matéria (com tópicos, registros e os dias escolhidos para ela). */
export function apagarMateria(estado, id) {
  const materia = estado.materias.find((item) => item.id === id)
  const ids = new Set(materia?.topicos.map((topico) => topico.id))

  return {
    ...estado,
    materias: estado.materias.filter((item) => item.id !== id),
    notas: estado.notas.filter((nota) => !ids.has(nota[2])),
    parciais: estado.parciais.filter((parte) => !ids.has(parte[2])),
    ajustes: Object.fromEntries(
      Object.entries(estado.ajustes).filter(([, valor]) => valor !== id),
    ),
  }
}

/** Tira um tópico (e os registros dele). */
export function apagarTopico(estado, idDoTopico) {
  return {
    ...estado,
    materias: estado.materias.map((materia) => ({
      ...materia,
      topicos: materia.topicos.filter((topico) => topico.id !== idDoTopico),
    })),
    notas: estado.notas.filter((nota) => nota[2] !== idDoTopico),
    parciais: estado.parciais.filter((parte) => parte[2] !== idDoTopico),
  }
}

/* ---------- Desempenho (relatório) ---------- */

/** Porcentagem inteira (0 quando não há base). */
export const porcento = (parte, todo) =>
  todo ? Math.round((parte / todo) * 100) : 0

/**
 * O andamento de um conjunto de tópicos (todos, ou os de uma matéria):
 * - `total`, `novos` (a estudar), `emEstudo` (começados, sem concluir),
 *   `revisao`, `dominados`;
 * - `estudados`: concluídos pelo menos uma vez (com nível);
 * - `revisados`: estudados e revisados depois (duas notas ou mais);
 * - `soUmaVez`: estudados uma vez só, ainda sem revisão;
 * - `vencidos`: com a revisão para hoje ou atrasada;
 * - `dominio`: média do domínio dos estudados (0 a 10) e `nivel`, o mesmo
 *   em nível médio (1 a 5);
 * - `porNivel`: quantos estudados estão em cada nível, do 1 ao 5.
 */
export function andamentoDoConteudo(topicos) {
  const estudados = topicos.filter((topico) => topico.notas.length > 0)
  const revisados = estudados.filter((topico) => topico.notas.length >= 2)
  const emEstudo = topicos.filter((topico) => topico.status === 'emEstudo')

  return {
    total: topicos.length,
    novos: topicos.length - estudados.length - emEstudo.length,
    emEstudo: emEstudo.length,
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
 * - `historico`: os registros, do mais novo para o mais antigo, cada um com
 *   o `tipo`: "estudo" (o primeiro concluído do tópico), "revisao" ou
 *   "parcial" (uma parte, sem concluir; sem nível).
 * Em `geral`, `estudos` são as primeiras notas dos tópicos e `revisoes`, as
 * outras.
 */
export function desempenhoDoEstudo(estado, hoje) {
  const topicos = topicosComSituacao(estado, hoje)
  const estudados = topicos.filter((topico) => topico.notas.length > 0)
  const porId = new Map(topicos.map((topico) => [topico.id, topico]))

  const porMateria = estado.materias.map((materia) => {
    const daMateria = topicos.filter(
      (topico) => topico.materia.id === materia.id,
    )
    const comNota = daMateria.filter((topico) => topico.notas.length > 0)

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
    historico: historicoDasNotas(estado.notas, estado.parciais, porId),
  }
}

/**
 * As notas, da mais nova para a mais antiga, cada uma com o `tipo`: a
 * primeira nota de um tópico é o "estudo"; só as seguintes são "revisao"
 * (não se revisa o que ainda não foi estudado).
 */
function historicoDasNotas(notas, parciais, porId) {
  const vistos = new Set()
  const concluidos = [...notas]
    .sort((a, b) => `${a[0]} ${a[1]}`.localeCompare(`${b[0]} ${b[1]}`))
    .map(([dia, hora, id, nota]) => {
      const tipo = vistos.has(id) ? 'revisao' : 'estudo'

      vistos.add(id)

      return { dia, hora, nota, tipo, topico: porId.get(id) }
    })
  const partes = parciais.map(([dia, hora, id]) => ({
    dia,
    hora,
    nota: null,
    tipo: 'parcial',
    topico: porId.get(id),
  }))

  return [...concluidos, ...partes].sort((a, b) =>
    `${b.dia} ${b.hora}`.localeCompare(`${a.dia} ${a.hora}`),
  )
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

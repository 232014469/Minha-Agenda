import { ALFABETO } from '../../sync/cripto'

/**
 * Grupos da Comunidade: cada grupo é um cofre criptografado no mesmo
 * servidor da sincronização, aberto por um código de entrada
 * (GRUP-XXXX-XXXX-XXXX-XXXX-XXXX). Quem tem o código entra; o servidor só vê
 * texto embaralhado.
 *
 * O grupo: `{ nome, nomeEm, membros, cartoes, prazos, recados, mensagens,
 * secoes, sprints }`.
 * - membros: `{ id, nome, cor, em }`;
 * - cartoes (quadro de post-its): `{ id, titulo, coluna, responsaveis,
 *   inicio?, prazo, depende?, pai?, descricao?, autor, alteradoEm,
 *   apagado? }`
 *   (`inicio`: "AAAA-MM-DD"; `depende`: ids das tarefas que precisam vir
 *   antes; os dois para o Gantt; `pai`: a tarefa principal de uma
 *   subtarefa; `descricao`: o que é para fazer, em texto livre; `item`: o
 *   item do Backlog de onde a tarefa saiu);
 * - recados podem ter `enquete: { opcoes: [{ id, texto }], varias? }`, e
 *   os votos ficam em `votos`: `{ id (recado~membro), recado, membro,
 *   opcoes: [ids], alteradoEm }`, um por pessoa em cada enquete;
 * - fotos (organograma): `{ id (do membro), imagem ("data:image/…"),
 *   alteradoEm }`, cada um põe a sua (pequena, já recortada no hexágono);
 * - itens (Backlog: o que o projeto precisa entregar, por prioridade):
 *   `{ id, titulo, descricao?, prioridade ('alta' | 'media' | 'baixa'),
 *   tamanho? ('P' | 'M' | 'G'), ordem, autor, alteradoEm, apagado? }`;
 * - prazos: `{ id, titulo, data, autor, alteradoEm, apagado? }`;
 * - recados: `{ id, texto, autor, fixado, alteradoEm, apagado? }`;
 * - mensagens (chat): `{ id, texto, autor, em }`;
 * - secoes (Backlog: o que é o projeto, organização, regras):
 *   `{ id, titulo, texto, ordem, autor, alteradoEm, apagado? }`;
 * - sprints (Gantt): `{ id, nome, inicio, fim, cor?, alteradoEm, apagado? }`, com
 *   as datas em "AAAA-MM-DD" (cada sprint do tamanho que o grupo quiser);
 * - cargos (organograma do Backlog): `{ id (do membro), cargo, funcoes,
 *   chefe (id de quem a pessoa responde, ou ''), lider?, alteradoEm }`;
 * - respostas (aos recados): `{ id, recado (id do recado), texto, autor,
 *   alteradoEm, apagado? }`, numa lista à parte para duas respostas ao
 *   mesmo tempo não se atropelarem;
 * - disponibilidade: `{ id (do membro), horas: ["dia-hora"], alteradoEm }`,
 *   cada um preenche a sua (dia 0 = segunda; hora 7 a 22, o bloco que começa
 *   nela).
 * Itens apagados ficam marcados (`apagado`) para a exclusão chegar a todos.
 */

export const CONTEXTO = 'my-study/grupo'
export const PREFIXO = 'GRUP'
const TAMANHO = 20

export const COLUNAS = [
  { id: 'afazer', nome: 'A fazer' },
  { id: 'fazendo', nome: 'Fazendo' },
  { id: 'feito', nome: 'Feito' },
]

/** Cores dos membros, na ordem em que entram (as das matérias). */
export const CORES_DOS_MEMBROS = [
  'lilas',
  'azul',
  'verde',
  'laranja',
  'rosa',
  'turquesa',
  'amarelo',
  'anil',
  'vermelho',
  'lima',
  'marrom',
  'cinza',
]

const LIMITES = {
  cartoes: 200,
  prazos: 100,
  recados: 60,
  mensagens: 300,
  secoes: 30,
  sprints: 50,
  cargos: 40,
  respostas: 300,
  disponibilidade: 40,
  itens: 150,
  votos: 600,
  fotos: 40,
}

/** A foto já vem recortada e pequena: acima disso, é recusada. */
export const TAMANHO_MAXIMO_DA_FOTO = 40000

export const PRIORIDADES = [
  { id: 'alta', nome: 'Alta' },
  { id: 'media', nome: 'Média' },
  { id: 'baixa', nome: 'Baixa' },
]
export const TAMANHOS = ['P', 'M', 'G']

/**
 * O Backlog já vem com este modelo (enxuto, no padrão de um projeto em
 * Scrum). As seções só passam a existir no grupo quando alguém edita ou
 * apaga; os ids fixos evitam duplicar se duas pessoas mexerem ao mesmo
 * tempo. `antigos`: títulos de quem criou a seção antes do modelo.
 */
export const SECOES_PADRAO = [
  {
    id: 'padrao-visao',
    ordem: 1,
    titulo: 'Visão do projeto',
    antigos: ['O que é o projeto'],
    texto:
      'Objetivo: …\nPara quem: …\nEntrega final: …\nDisciplina e professor(a): …',
  },
  {
    id: 'padrao-escopo',
    ordem: 2,
    titulo: 'Escopo',
    antigos: [],
    texto: 'Entra:\n- …\n\nNão entra:\n- …',
  },
  {
    id: 'padrao-organizacao',
    ordem: 4,
    titulo: 'Como nos organizamos',
    antigos: [],
    texto:
      'Reuniões: … (dia e horário)\nArquivos: … (onde ficam)\nAvisos: … (onde a gente se fala)',
  },
  {
    id: 'padrao-pronto',
    ordem: 5,
    titulo: 'Definição de pronto',
    antigos: [],
    texto:
      '- Feito e revisado por outra pessoa do grupo\n- Arquivo na pasta do grupo\n- Marcado como Feito no Quadro',
  },
  {
    id: 'padrao-regras',
    ordem: 6,
    titulo: 'Regras do grupo',
    antigos: ['Regras'],
    texto:
      '- Avisar atrasos com pelo menos 1 dia de antecedência\n- Responder os recados em até 24 h\n- Dividir as tarefas de forma justa',
  },
]

/**
 * As seções do Backlog para mostrar: as do grupo e, das do modelo, as que
 * ninguém mexeu ainda (marcadas `modelo: true`). Uma seção do modelo apagada
 * não volta (fica em `apagadasDoModelo`, para dar para restaurar).
 */
export function secoesDoBacklog(secoes) {
  const porId = new Map(secoes.map((secao) => [secao.id, secao]))
  const vivasDoGrupo = secoes.filter((secao) => !secao.apagado)
  const titulos = new Set(vivasDoGrupo.map((secao) => secao.titulo))
  const doModelo = SECOES_PADRAO.filter(
    (padrao) =>
      !porId.has(padrao.id) &&
      ![padrao.titulo, ...padrao.antigos].some((titulo) => titulos.has(titulo)),
  ).map(({ id, ordem, titulo, texto }) => ({
    id,
    ordem,
    titulo,
    texto,
    modelo: true,
    alteradoEm: 0,
  }))

  return {
    secoes: [...vivasDoGrupo, ...doModelo].sort(
      (a, b) => a.ordem - b.ordem || a.alteradoEm - b.alteradoEm,
    ),
    apagadasDoModelo: SECOES_PADRAO.filter(
      (padrao) => porId.get(padrao.id)?.apagado,
    ),
  }
}

export function novoId(agora = Date.now()) {
  return `${agora.toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Sorteia um código de entrada, já formatado. */
export function gerarCodigo() {
  const sorteio = crypto.getRandomValues(new Uint8Array(TAMANHO))
  const letras = Array.from(sorteio, (n) => ALFABETO[n % ALFABETO.length])

  return formatarCodigo(letras.join(''))
}

export function formatarCodigo(cru) {
  return [PREFIXO, ...(cru.match(/.{1,4}/g) ?? [])].join('-')
}

/** Aceita o código do jeito que vier; devolve os 20 caracteres ou null. */
export function lerCodigo(texto) {
  let limpo = String(texto ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')

  if (limpo.startsWith(PREFIXO) && limpo.length === TAMANHO + PREFIXO.length) {
    limpo = limpo.slice(PREFIXO.length)
  }

  return limpo.length === TAMANHO &&
    [...limpo].every((letra) => ALFABETO.includes(letra))
    ? limpo
    : null
}

export const GRUPO_VAZIO = {
  nome: '',
  nomeEm: 0,
  membros: [],
  cartoes: [],
  prazos: [],
  recados: [],
  mensagens: [],
  secoes: [],
  sprints: [],
  cargos: [],
  respostas: [],
  disponibilidade: [],
  itens: [],
  votos: [],
  fotos: [],
}

const texto = (valor, maximo) =>
  typeof valor === 'string' ? valor.trim().slice(0, maximo) : ''
const numero = (valor) => (Number.isFinite(valor) ? valor : 0)
const lista = (valor) => (Array.isArray(valor) ? valor : [])
const comId = (item) => item && typeof item.id === 'string' && item.id
const dia = (valor) =>
  typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : ''

/** A enquete de um recado: de 2 a 8 opções com texto (senão, nenhuma). */
function enqueteValida(enquete) {
  if (!enquete || typeof enquete !== 'object') return {}

  const opcoes = lista(enquete.opcoes)
    .filter(comId)
    .map((opcao) => ({ id: opcao.id, texto: texto(opcao.texto, 80) }))
    .filter((opcao) => opcao.texto)
    .slice(0, 8)

  return opcoes.length >= 2
    ? { enquete: { opcoes, ...(enquete.varias && { varias: true }) } }
    : {}
}

/** Só o que tem a forma certa (o que vem do servidor pode estar estragado). */
export function validarGrupo(bruto) {
  if (!bruto || typeof bruto !== 'object') return { ...GRUPO_VAZIO }

  return {
    nome: texto(bruto.nome, 60),
    nomeEm: numero(bruto.nomeEm),
    membros: lista(bruto.membros)
      .filter(comId)
      .map((membro) => ({
        id: membro.id,
        nome: texto(membro.nome, 40) || 'Sem nome',
        cor: CORES_DOS_MEMBROS.includes(membro.cor) ? membro.cor : 'lilas',
        em: numero(membro.em),
        ...(membro.saiu && { saiu: true }),
      })),
    cartoes: lista(bruto.cartoes)
      .filter(comId)
      .map((cartao) => ({
        id: cartao.id,
        titulo: texto(cartao.titulo, 120),
        coluna: COLUNAS.some((coluna) => coluna.id === cartao.coluna)
          ? cartao.coluna
          : 'afazer',
        responsaveis: lista(cartao.responsaveis).filter(
          (id) => typeof id === 'string',
        ),
        inicio: dia(cartao.inicio),
        ...(cartao.marco && { marco: true }),
        depende: lista(cartao.depende)
          .filter((id) => typeof id === 'string' && id !== cartao.id)
          .slice(0, 20),
        prazo: typeof cartao.prazo === 'string' ? cartao.prazo : '',
        ...(typeof cartao.pai === 'string' &&
          cartao.pai &&
          cartao.pai !== cartao.id && { pai: cartao.pai }),
        ...(typeof cartao.item === 'string' &&
          cartao.item && { item: cartao.item }),
        ...(texto(cartao.descricao, 2000) && {
          descricao: texto(cartao.descricao, 2000),
        }),
        autor: texto(cartao.autor, 40),
        alteradoEm: numero(cartao.alteradoEm),
        ...(typeof cartao.alteradoPor === 'string' && {
          alteradoPor: cartao.alteradoPor,
        }),
        ...(cartao.apagado && { apagado: true }),
      })),
    prazos: lista(bruto.prazos)
      .filter(comId)
      .map((prazo) => ({
        id: prazo.id,
        titulo: texto(prazo.titulo, 120),
        data: typeof prazo.data === 'string' ? prazo.data : '',
        autor: texto(prazo.autor, 40),
        alteradoEm: numero(prazo.alteradoEm),
        ...(prazo.apagado && { apagado: true }),
      })),
    recados: lista(bruto.recados)
      .filter(comId)
      .map((recado) => ({
        id: recado.id,
        texto: texto(recado.texto, 500),
        autor: texto(recado.autor, 40),
        fixado: Boolean(recado.fixado),
        ...enqueteValida(recado.enquete),
        alteradoEm: numero(recado.alteradoEm),
        ...(typeof recado.alteradoPor === 'string' && {
          alteradoPor: recado.alteradoPor,
        }),
        ...(recado.apagado && { apagado: true }),
      })),
    mensagens: lista(bruto.mensagens)
      .filter(comId)
      .map((mensagem) => ({
        id: mensagem.id,
        texto: texto(mensagem.texto, 1000),
        autor: texto(mensagem.autor, 40),
        em: numero(mensagem.em),
      }))
      .filter((mensagem) => mensagem.texto),
    secoes: lista(bruto.secoes)
      .filter(comId)
      .map((secao) => ({
        id: secao.id,
        titulo: texto(secao.titulo, 80),
        texto: texto(secao.texto, 4000),
        ordem: numero(secao.ordem),
        autor: texto(secao.autor, 40),
        alteradoEm: numero(secao.alteradoEm),
        ...(secao.apagado && { apagado: true }),
      })),
    fotos: lista(bruto.fotos)
      .filter(comId)
      .filter(
        (foto) =>
          foto.apagado ||
          (typeof foto.imagem === 'string' &&
            /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(
              foto.imagem,
            ) &&
            foto.imagem.length <= TAMANHO_MAXIMO_DA_FOTO),
      )
      .map((foto) => ({
        id: foto.id,
        ...(foto.apagado ? { apagado: true } : { imagem: foto.imagem }),
        alteradoEm: numero(foto.alteradoEm),
      })),
    votos: lista(bruto.votos)
      .filter(comId)
      .filter(
        (voto) =>
          typeof voto.recado === 'string' && typeof voto.membro === 'string',
      )
      .map((voto) => ({
        id: voto.id,
        recado: voto.recado,
        membro: voto.membro,
        opcoes: lista(voto.opcoes)
          .filter((id) => typeof id === 'string')
          .slice(0, 8),
        alteradoEm: numero(voto.alteradoEm),
      })),
    itens: lista(bruto.itens)
      .filter(comId)
      .map((item) => ({
        id: item.id,
        titulo: texto(item.titulo, 120),
        ...(texto(item.descricao, 2000) && {
          descricao: texto(item.descricao, 2000),
        }),
        prioridade: PRIORIDADES.some(({ id }) => id === item.prioridade)
          ? item.prioridade
          : 'media',
        ...(TAMANHOS.includes(item.tamanho) && { tamanho: item.tamanho }),
        ordem: numero(item.ordem),
        autor: texto(item.autor, 40),
        alteradoEm: numero(item.alteradoEm),
        ...(item.apagado && { apagado: true }),
      }))
      .filter((item) => item.apagado || item.titulo),
    sprints: lista(bruto.sprints)
      .filter(comId)
      .map((sprint) => ({
        id: sprint.id,
        nome: texto(sprint.nome, 40),
        inicio: dia(sprint.inicio),
        fim: dia(sprint.fim),
        ...(CORES_DOS_MEMBROS.includes(sprint.cor) && { cor: sprint.cor }),
        alteradoEm: numero(sprint.alteradoEm),
        ...(sprint.apagado && { apagado: true }),
      }))
      .filter((sprint) => sprint.apagado || (sprint.inicio && sprint.fim)),
    cargos: lista(bruto.cargos)
      .filter(comId)
      .map((cargo) => ({
        id: cargo.id,
        cargo: texto(cargo.cargo, 40),
        funcoes: lista(cargo.funcoes)
          .map((funcao) => texto(funcao, 60))
          .filter(Boolean)
          .slice(0, 8),
        chefe: typeof cargo.chefe === 'string' ? cargo.chefe : '',
        ...(cargo.lider && { lider: true }),
        alteradoEm: numero(cargo.alteradoEm),
      })),
    respostas: lista(bruto.respostas)
      .filter(comId)
      .map((resposta) => ({
        id: resposta.id,
        recado: typeof resposta.recado === 'string' ? resposta.recado : '',
        texto: texto(resposta.texto, 500),
        autor: texto(resposta.autor, 40),
        alteradoEm: numero(resposta.alteradoEm),
        ...(typeof resposta.alteradoPor === 'string' && {
          alteradoPor: resposta.alteradoPor,
        }),
        ...(resposta.apagado && { apagado: true }),
      }))
      .filter((resposta) => resposta.recado && resposta.texto),
    disponibilidade: lista(bruto.disponibilidade)
      .filter(comId)
      .map((item) => ({
        id: item.id,
        horas: [
          ...new Set(
            lista(item.horas).filter(
              (hora) =>
                typeof hora === 'string' &&
                /^[0-6]-([7-9]|1\d|2[0-2])$/.test(hora),
            ),
          ),
        ],
        alteradoEm: numero(item.alteradoEm),
      })),
  }
}

/** Junta duas listas pelo id: em cada item, vale o mais recente. */
function juntar(daqui, deLa, campo = 'alteradoEm') {
  const porId = new Map()

  for (const item of [...deLa, ...daqui]) {
    const outro = porId.get(item.id)

    if (!outro || (item[campo] ?? 0) >= (outro[campo] ?? 0)) {
      porId.set(item.id, item)
    }
  }

  return [...porId.values()]
}

const maisNovos = (itens, limite, campo = 'alteradoEm') =>
  [...itens].sort((a, b) => (a[campo] ?? 0) - (b[campo] ?? 0)).slice(-limite)

/**
 * Junta o grupo deste aparelho com o do servidor (outro membro pode ter
 * mexido ao mesmo tempo): entra tudo dos dois e, no mesmo item, vale a
 * mudança mais recente. O chat guarda só as últimas 300 mensagens.
 */
export function mesclarGrupos(daqui, deLa) {
  const a = validarGrupo(daqui)
  const b = validarGrupo(deLa)
  const nomeDaqui = a.nomeEm >= b.nomeEm

  return {
    nome: nomeDaqui ? a.nome : b.nome,
    nomeEm: Math.max(a.nomeEm, b.nomeEm),
    membros: juntar(a.membros, b.membros, 'em'),
    cartoes: maisNovos(juntar(a.cartoes, b.cartoes), LIMITES.cartoes),
    prazos: maisNovos(juntar(a.prazos, b.prazos), LIMITES.prazos),
    recados: maisNovos(juntar(a.recados, b.recados), LIMITES.recados),
    mensagens: maisNovos(
      juntar(a.mensagens, b.mensagens, 'em'),
      LIMITES.mensagens,
      'em',
    ),
    secoes: maisNovos(juntar(a.secoes, b.secoes), LIMITES.secoes),
    sprints: maisNovos(juntar(a.sprints, b.sprints), LIMITES.sprints),
    cargos: maisNovos(juntar(a.cargos, b.cargos), LIMITES.cargos),
    respostas: maisNovos(juntar(a.respostas, b.respostas), LIMITES.respostas),
    disponibilidade: maisNovos(
      juntar(a.disponibilidade, b.disponibilidade),
      LIMITES.disponibilidade,
    ),
    itens: maisNovos(juntar(a.itens, b.itens), LIMITES.itens),
    votos: maisNovos(juntar(a.votos, b.votos), LIMITES.votos),
    fotos: maisNovos(juntar(a.fotos, b.fotos), LIMITES.fotos),
  }
}

/** Um grupo novo, com quem criou já dentro. */
export function criarGrupo(nome, membro, agora = Date.now()) {
  return {
    ...GRUPO_VAZIO,
    nome: texto(nome, 60) || 'Grupo',
    nomeEm: agora,
    membros: [{ ...membro, em: agora }],
  }
}

/** Entra (ou volta) no grupo com o nome escolhido, numa cor livre. */
export function entrarNoGrupo(grupo, { id, nome }, agora = Date.now()) {
  const usadas = new Set(grupo.membros.map((membro) => membro.cor))
  const existente = grupo.membros.find((membro) => membro.id === id)
  const cor =
    existente?.cor ??
    CORES_DOS_MEMBROS.find((cada) => !usadas.has(cada)) ??
    CORES_DOS_MEMBROS[grupo.membros.length % CORES_DOS_MEMBROS.length]
  const membro = { id, nome: texto(nome, 40) || 'Sem nome', cor, em: agora }

  return {
    ...grupo,
    membros: [...grupo.membros.filter((outro) => outro.id !== id), membro],
  }
}

/** Troca (ou cria) um item de uma lista do grupo, carimbando a hora. */
export function guardarItem(grupo, lista, item, agora = Date.now()) {
  const novo = { ...item, alteradoEm: agora }

  return {
    ...grupo,
    [lista]: [...grupo[lista].filter((outro) => outro.id !== item.id), novo],
  }
}

/** Apaga um item (fica marcado, para a exclusão chegar a todos). */
export function apagarItem(grupo, lista, id, agora = Date.now()) {
  const item = grupo[lista].find((outro) => outro.id === id)

  return item
    ? guardarItem(grupo, lista, { ...item, apagado: true }, agora)
    : grupo
}

export function mandarMensagem(grupo, autor, texto, agora = Date.now()) {
  return {
    ...grupo,
    mensagens: [
      ...grupo.mensagens,
      {
        id: novoId(agora),
        texto: texto.trim().slice(0, 1000),
        autor,
        em: agora,
      },
    ],
  }
}

/** Itens que ainda existem (sem os apagados). */
export const vivos = (itens) => itens.filter((item) => !item.apagado)

/**
 * Os líderes do grupo: quem foi marcado como líder (no organograma). Sem
 * ninguém marcado, é quem está no grupo há mais tempo (quem criou). Só eles
 * editam o Backlog e o organograma e veem o engajamento de cada um.
 */
export function lideresDo(grupo) {
  const ativos = grupo.membros.filter((membro) => !membro.saiu)
  const marcados = ativos.filter((membro) =>
    (grupo.cargos ?? []).some((cargo) => cargo.id === membro.id && cargo.lider),
  )

  if (marcados.length) return marcados.map((membro) => membro.id)

  const maisAntigo = [...ativos].sort((a, b) => a.em - b.em)[0]

  return maisAntigo ? [maisAntigo.id] : []
}

/**
 * Carimba quem mexeu (`alteradoPor`) em tudo o que mudou entre `antes` e
 * `depois` (para os outros saberem que foi outra pessoa).
 */
export function carimbarAutor(antes, depois, membroId) {
  const carimbado = { ...depois }

  for (const lista of ['cartoes', 'recados', 'respostas']) {
    const anteriores = new Map(
      (antes[lista] ?? []).map((item) => [item.id, item.alteradoEm]),
    )

    carimbado[lista] = (depois[lista] ?? []).map((item) =>
      anteriores.get(item.id) === item.alteradoEm
        ? item
        : { ...item, alteradoPor: membroId },
    )
  }

  return carimbado
}

/**
 * As novidades para mim desde `desde`: tarefas minhas que outra pessoa criou
 * ou mudou, e respostas de outros aos meus recados.
 */
export function novidadesPara(grupo, membroId, desde) {
  const deOutro = (item) =>
    item.alteradoEm > desde && item.alteradoPor && item.alteradoPor !== membroId
  const meusRecados = new Set(
    (grupo.recados ?? [])
      .filter((recado) => recado.autor === membroId)
      .map((recado) => recado.id),
  )

  return (
    (grupo.cartoes ?? []).filter(
      (cartao) =>
        !cartao.apagado &&
        cartao.responsaveis.includes(membroId) &&
        deOutro(cartao),
    ).length +
    (grupo.respostas ?? []).filter(
      (resposta) =>
        !resposta.apagado &&
        meusRecados.has(resposta.recado) &&
        deOutro(resposta),
    ).length
  )
}

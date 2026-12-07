import { useEffect, useSyncExternalStore } from 'react'
import { APP } from '../../config/app'
import { sincronizacaoLigada } from '../../sync/cofre'
import {
  EVENTO_EXTRAS_RECEBIDOS,
  ITENS_EXTRAS,
  marcarExtra,
} from '../../sync/extras'
import {
  carimbarAutor,
  novidadesPara,
  criarGrupo,
  entrarNoGrupo,
  formatarCodigo,
  gerarCodigo,
  lerCodigo,
  novoId,
  validarGrupo,
} from './grupo'
import { sincronizarGrupo } from './servidor'

/**
 * Os grupos da Comunidade deste aparelho:
 * - a lista (`{ codigo, membroId, meuNome, materiaId?, dono? }`), que vai na sincronização
 *   pessoal (assim os grupos aparecem nos outros aparelhos da pessoa);
 * - uma cópia de cada grupo, guardada só aqui, para abrir rápido e sem
 *   internet. A cópia anda com o servidor a cada mudança e de tempos em
 *   tempos (ver useGrupoAoVivo e useGruposEmSegundoPlano).
 */
const CHAVE_LISTA = ITENS_EXTRAS.grupos
const chaveDaCopia = (codigo) => `${APP.chaveDosDados}.grupo.${codigo}`
// Quando abri o grupo pela última vez neste aparelho (para as novidades)
const chaveDoVisto = (codigo) => `${chaveDaCopia(codigo)}.visto`

function lerVisto(codigo) {
  try {
    const salvo = Number(localStorage.getItem(chaveDoVisto(codigo)))

    if (salvo) return salvo
    // Grupo que já estava aqui: começa a contar de agora
    localStorage.setItem(chaveDoVisto(codigo), String(Date.now()))
  } catch {
    // Sem armazenamento: conta a partir de agora
  }

  return Date.now()
}

const ouvintes = new Set()
let estado = { lista: lerLista(), copias: {}, situacao: {}, vistos: {} }

estado.copias = Object.fromEntries(
  estado.lista.map((item) => [item.codigo, lerCopia(item.codigo)]),
)
estado.vistos = Object.fromEntries(
  estado.lista.map((item) => [item.codigo, lerVisto(item.codigo)]),
)

/** Marca o grupo como visto agora (zera as novidades dele). */
export function marcarVisto(codigo) {
  const agora = Date.now()

  try {
    localStorage.setItem(chaveDoVisto(codigo), String(agora))
  } catch {
    // tanto faz
  }
  mudar({ vistos: { ...estado.vistos, [codigo]: agora } })
}

function lerLista() {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_LISTA) ?? '[]')

    return (Array.isArray(lista) ? lista : [])
      .filter(
        (item) =>
          item &&
          lerCodigo(item.codigo) === item.codigo &&
          typeof item.membroId === 'string',
      )
      .map((item) => ({
        ...item,
        materiaId: typeof item.materiaId === 'string' ? item.materiaId : null,
        ...(typeof item.dono === 'boolean' ? { dono: item.dono } : {}),
      }))
  } catch {
    return []
  }
}

function lerCopia(codigo) {
  try {
    return validarGrupo(JSON.parse(localStorage.getItem(chaveDaCopia(codigo))))
  } catch {
    return validarGrupo(null)
  }
}

function mudar(novo) {
  estado = { ...estado, ...novo }
  for (const ouvinte of ouvintes) ouvinte()
}

function guardarLista(lista) {
  try {
    localStorage.setItem(CHAVE_LISTA, JSON.stringify(lista))
    marcarExtra('grupos')
  } catch {
    // Sem armazenamento: vale só até fechar.
  }
  mudar({ lista })
}

function guardarCopia(codigo, grupo) {
  try {
    localStorage.setItem(chaveDaCopia(codigo), JSON.stringify(grupo))
  } catch {
    // Sem espaço: fica só na memória
  }
  mudar({ copias: { ...estado.copias, [codigo]: grupo } })
}

function marcarSituacao(codigo, situacao) {
  mudar({
    situacao: {
      ...estado.situacao,
      [codigo]: { ...estado.situacao[codigo], ...situacao },
    },
  })
}

// A lista chegou de outro aparelho da pessoa: relê
if (typeof window !== 'undefined') {
  window.addEventListener(EVENTO_EXTRAS_RECEBIDOS, (evento) => {
    if (!evento.detail?.includes('grupos')) return

    const lista = lerLista()

    mudar({
      vistos: Object.fromEntries(
        lista.map((item) => [
          item.codigo,
          estado.vistos[item.codigo] ?? lerVisto(item.codigo),
        ]),
      ),
    })
    mudar({
      lista,
      copias: Object.fromEntries(
        lista.map((item) => [
          item.codigo,
          estado.copias[item.codigo] ?? lerCopia(item.codigo),
        ]),
      ),
    })
  })
}

// Uma rodada por vez em cada grupo (as próximas esperam a anterior)
const filas = new Map()

/** Anda com o servidor: manda o que mudou aqui e traz o dos outros. */
export function sincronizar(codigo) {
  const anterior = filas.get(codigo) ?? Promise.resolve()
  const rodada = anterior
    .catch(() => {})
    .then(async () => {
      if (!estado.lista.some((item) => item.codigo === codigo)) return

      marcarSituacao(codigo, { ocupado: true })
      try {
        const grupo = await sincronizarGrupo({
          codigo,
          local: estado.copias[codigo] ?? null,
        })

        if (grupo) guardarCopia(codigo, grupo)
        marcarSituacao(codigo, {
          ocupado: false,
          erro: null,
          em: Date.now(),
        })
      } catch (erro) {
        marcarSituacao(codigo, {
          ocupado: false,
          erro: navigator.onLine === false ? 'Sem internet.' : erro.message,
        })
      }
    })

  filas.set(codigo, rodada)

  return rodada
}

/** Muda o grupo aqui na hora e manda para o servidor. */
export function alterarGrupo(codigo, mudanca) {
  const atual = estado.copias[codigo]

  if (!atual) return

  const eu = estado.lista.find((item) => item.codigo === codigo)?.membroId

  guardarCopia(codigo, carimbarAutor(atual, mudanca(atual), eu))
  sincronizar(codigo)
}

/** Cria um grupo; quem criou já entra. Devolve o código. */
export async function criarNovoGrupo(nomeDoGrupo, meuNome, materiaId = null) {
  const codigo = lerCodigo(gerarCodigo())
  const membroId = novoId()
  const grupo = entrarNoGrupo(criarGrupo(nomeDoGrupo, { id: membroId }), {
    id: membroId,
    nome: meuNome,
  })

  marcarVisto(codigo)
  guardarCopia(codigo, grupo)
  guardarLista([
    ...estado.lista,
    { codigo, membroId, meuNome: meuNome.trim(), materiaId, dono: true },
  ])
  await sincronizar(codigo)

  return formatarCodigo(codigo)
}

/** Entra num grupo pelo código. Lança erro se o código não existe. */
export async function entrarComCodigo(texto, meuNome, materiaId = null) {
  const codigo = lerCodigo(texto)

  if (!codigo) {
    throw new Error(
      'Esse código não está no formato GRUP-XXXX-XXXX-XXXX-XXXX-XXXX.',
    )
  }
  if (estado.lista.some((item) => item.codigo === codigo)) {
    throw new Error('Você já está nesse grupo.')
  }

  const grupo = await sincronizarGrupo({ codigo })

  if (!grupo) throw new Error('Nenhum grupo com esse código.')

  const membroId = novoId()

  marcarVisto(codigo)
  guardarCopia(codigo, entrarNoGrupo(grupo, { id: membroId, nome: meuNome }))
  guardarLista([
    ...estado.lista,
    { codigo, membroId, meuNome: meuNome.trim(), materiaId, dono: false },
  ])
  await sincronizar(codigo)
}

/**
 * Liga o grupo a uma matéria (ou desliga, com `null`). É só para você:
 * o grupo ganha a cor da matéria aqui e nos seus outros aparelhos.
 */
export function ligarMateria(codigo, materiaId) {
  guardarLista(
    estado.lista.map((item) =>
      item.codigo === codigo ? { ...item, materiaId: materiaId || null } : item,
    ),
  )
}

/** Sai do grupo (os outros veem que saiu) e esquece ele neste aparelho. */
export async function sairDoGrupo(codigo) {
  const item = estado.lista.find((outro) => outro.codigo === codigo)

  if (!item) return

  alterarGrupo(codigo, (grupo) => ({
    ...grupo,
    membros: grupo.membros.map((membro) =>
      membro.id === item.membroId
        ? { ...membro, saiu: true, em: Date.now() }
        : membro,
    ),
  }))
  await filas.get(codigo)?.catch(() => {})

  guardarLista(estado.lista.filter((outro) => outro.codigo !== codigo))
  try {
    localStorage.removeItem(chaveDaCopia(codigo))
  } catch {
    // tanto faz
  }
  const copias = { ...estado.copias }

  delete copias[codigo]
  mudar({ copias })
}

function assinar(ouvinte) {
  ouvintes.add(ouvinte)

  return () => ouvintes.delete(ouvinte)
}

/**
 * Quem criou o grupo (só essa pessoa vê o código de entrada). Grupos antigos,
 * de antes de guardar isso: quem criou é o primeiro membro.
 */
export const souDono = (item) =>
  item.dono ?? item.grupo.membros[0]?.id === item.membroId

/** Os grupos daqui: `[{ codigo, membroId, meuNome, grupo, situacao }]`. */
export function useMeusGrupos() {
  const atual = useSyncExternalStore(assinar, () => estado)

  return atual.lista.map((item) => ({
    ...item,
    codigoFormatado: formatarCodigo(item.codigo),
    grupo: atual.copias[item.codigo] ?? validarGrupo(null),
    situacao: atual.situacao[item.codigo] ?? {},
    novidades: novidadesPara(
      atual.copias[item.codigo] ?? validarGrupo(null),
      item.membroId,
      atual.vistos[item.codigo] ?? Infinity,
    ),
  }))
}

/** Enquanto o grupo está aberto na tela: anda com o servidor a cada 8 s. */
export function useGrupoAoVivo(codigo) {
  useEffect(() => {
    if (!codigo || !sincronizacaoLigada) return undefined

    sincronizar(codigo)
    const relogio = setInterval(() => {
      if (document.visibilityState === 'visible') sincronizar(codigo)
    }, 8000)

    return () => clearInterval(relogio)
  }, [codigo])
}

/** No resto do app: todos os grupos, a cada 2 minutos (prazos na Agenda). */
export function useGruposEmSegundoPlano() {
  useEffect(() => {
    if (!sincronizacaoLigada) return undefined

    function rodada() {
      if (document.visibilityState !== 'visible') return
      for (const item of estado.lista) sincronizar(item.codigo)
    }

    rodada()
    const relogio = setInterval(rodada, 2 * 60 * 1000)

    return () => clearInterval(relogio)
  }, [])
}

/** Quantas novidades há em todos os grupos (para o menu). */
export function useNovidadesDaComunidade() {
  return useMeusGrupos().reduce((soma, item) => soma + item.novidades, 0)
}

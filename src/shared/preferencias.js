import { useSyncExternalStore } from 'react'
import { APP } from '../config/app'
import { EVENTO_EXTRAS_RECEBIDOS, marcarExtra } from '../sync/extras'
import { ehGato } from './gatinhos/gatos'
import { jaUsavaOApp } from './primeiraVez'
import {
  OPCOES_DE_FOCO,
  OPCOES_DE_PAUSA,
  PADRAO_DA_PAUSA,
  PADRAO_DO_FOCO,
} from './relogio/pomodoro'

/**
 * Preferências deste aparelho (não vão na sincronização): o mascote do menu,
 * se os sons tocam, se os bordões substituem alguns miados e o que fica no
 * alto do menu (`cantinho`): o gatinho, o relógio de estudo, o cartão "Hoje"
 * ou um quadro de lembrete; e se o céu é animado (`ceu`: sol, nuvens, chuva
 * e lua; desligado, sobram só as estrelas da noite) e o tamanho do
 * texto (`fonte`, ver FONTES). Sem ser o gatinho, ele some de todo lugar. Opções que saíram do app
 * são esquecidas ao ler.
 */
export const CANTINHOS = ['gatinho', 'relogio', 'hoje', 'lembrete']

/**
 * Para que a pessoa usa o app (`objetivo`): organizar as entregas da
 * faculdade ou estudar para um concurso, vestibular ou prova da escola. Muda
 * o menu e as telas. `null` é quem acabou de chegar e ainda não respondeu às
 * boas-vindas.
 */
export const OBJETIVOS = ['entregas', 'estudo']

/**
 * Tamanho do texto. Todo o app mede as letras em rem, então basta mudar o
 * tamanho da letra da página (styles em index.css, `data-fonte`) para tudo
 * crescer junto: textos, botões, cartões e espaços medidos em rem.
 */
export const FONTES = [
  { id: 'normal', nome: 'Normal', escala: 1 },
  { id: 'grande', nome: 'Grande', escala: 1.125 },
  { id: 'maior', nome: 'Maior', escala: 1.25 },
]

const PADRAO = {
  mascote: 'gato01',
  sons: true,
  bordoes: true,
  cantinho: 'lembrete',
  ceu: true,
  fonte: 'normal',
  // Plano de revisão das provas (ver features/revisao)
  revisao: true,
  revisaoMinutos: 60,
  revisaoDias: 5,
  // Avisos do navegador (prova amanhã, entrega hoje...), ver shared/lembretes
  lembretes: false,
  objetivo: 'entregas',
  // Relógio de estudo: minutos de foco e de pausa (ver relogio/pomodoro)
  relogioFoco: PADRAO_DO_FOCO,
  relogioPausa: PADRAO_DA_PAUSA,
  // O cantinho do outro modo de uso (ver trocarModo): cada modo lembra o seu
  cantinhoGuardado: null,
}
// Quem chega agora começa sóbrio: sem céu animado, e responde às
// boas-vindas (objetivo). Fica guardado na primeira leitura, senão, quando
// os dados aparecessem, a pessoa "viraria" quem já usava.
const PADRAO_DE_QUEM_CHEGA = {
  cantinho: 'lembrete',
  ceu: false,
  objetivo: null,
}
const CHAVE = `${APP.chaveDosDados}.preferencias`
const ouvintes = new Set()

function ler() {
  try {
    const guardadas = JSON.parse(localStorage.getItem(CHAVE) ?? '{}')
    const salvas = { ...PADRAO }

    for (const nome of Object.keys(PADRAO)) {
      if (nome in guardadas) salvas[nome] = guardadas[nome]
    }

    // Quem tinha desligado o "Gatinho na tela" fica com o relógio de estudo
    if (guardadas.gatinho === false && !('cantinho' in guardadas)) {
      salvas.cantinho = 'relogio'
    } else if (!('cantinho' in guardadas)) {
      if (jaUsavaOApp()) {
        // Quem já usava continua com o gatinho, que era o padrão até então
        salvas.cantinho = 'gatinho'
      } else {
        // Primeira vez: o lembrete, sem céu, e as boas-vindas.
        // O resto a pessoa liga nas Configurações, se quiser.
        Object.assign(salvas, PADRAO_DE_QUEM_CHEGA)
        localStorage.setItem(
          CHAVE,
          JSON.stringify({ ...guardadas, ...PADRAO_DE_QUEM_CHEGA }),
        )
      }
    }
    if (!CANTINHOS.includes(salvas.cantinho)) salvas.cantinho = PADRAO.cantinho
    if (!CANTINHOS.includes(salvas.cantinhoGuardado)) {
      salvas.cantinhoGuardado = null
    }
    if (!FONTES.some((fonte) => fonte.id === salvas.fonte)) {
      salvas.fonte = PADRAO.fonte
    }

    if (![30, 45, 60, 90, 120].includes(salvas.revisaoMinutos)) {
      salvas.revisaoMinutos = PADRAO.revisaoMinutos
    }
    if (![3, 5, 7].includes(salvas.revisaoDias)) {
      salvas.revisaoDias = PADRAO.revisaoDias
    }
    salvas.revisao = Boolean(salvas.revisao)
    salvas.lembretes = Boolean(salvas.lembretes)
    if (!OPCOES_DE_FOCO.includes(salvas.relogioFoco)) {
      salvas.relogioFoco = PADRAO.relogioFoco
    }
    if (!OPCOES_DE_PAUSA.includes(salvas.relogioPausa)) {
      salvas.relogioPausa = PADRAO.relogioPausa
    }
    if (salvas.objetivo !== null && !OBJETIVOS.includes(salvas.objetivo)) {
      salvas.objetivo = PADRAO.objetivo
    }

    // O lobinho saiu: quem tinha escolhido ele fica com o gatinho padrão.
    if (!ehGato(salvas.mascote)) salvas.mascote = PADRAO.mascote

    return salvas
  } catch {
    return { ...PADRAO }
  }
}

let atuais = ler()

function avisar() {
  for (const ouvinte of ouvintes) ouvinte()
}

export function lerPreferencias() {
  return atuais
}

export function mudarPreferencia(nome, valor) {
  if (atuais[nome] === valor) return

  atuais = { ...atuais, [nome]: valor }

  try {
    localStorage.setItem(CHAVE, JSON.stringify(atuais))
  } catch {
    // Sem armazenamento: vale só até fechar a página.
  }

  marcarExtra('preferencias')
  avisar()
}

/**
 * Troca o modo de uso (faculdade ou estudo). Cada modo lembra o que fica no
 * alto do menu: quem usa o lembrete na faculdade e o relógio no estudo
 * encontra cada um no seu modo ao voltar. Na primeira troca, o estudo
 * começa com o relógio no lugar do lembrete (e a faculdade, com o lembrete
 * no lugar do relógio).
 */
export function trocarModo(novo) {
  const { objetivo, cantinho, cantinhoGuardado } = atuais

  if (objetivo === novo) return

  let proximo = cantinhoGuardado ?? cantinho

  if (cantinhoGuardado === null) {
    if (novo === 'estudo' && cantinho === 'lembrete') proximo = 'relogio'
    if (novo === 'entregas' && cantinho === 'relogio') proximo = 'lembrete'
  }

  mudarPreferencia('cantinhoGuardado', cantinho)
  mudarPreferencia('cantinho', proximo)
  mudarPreferencia('objetivo', novo)
}

// Chegaram preferências mais novas de outro aparelho: relê e avisa a tela
if (typeof window !== 'undefined') {
  window.addEventListener(EVENTO_EXTRAS_RECEBIDOS, (evento) => {
    if (evento.detail?.includes('preferencias')) recarregarPreferencias()
  })
}

/**
 * Se os bordões tocam. Com o gatinho, eles substituem alguns miados, então
 * dependem dos miados ligados; sem o gatinho não há miados, e basta a chave
 * dos bordões.
 */
export function tocaBordoes({ sons, bordoes, cantinho }) {
  return Boolean(bordoes && (sons || cantinho !== 'gatinho'))
}

/** Relê do armazenamento (usado nos testes, que limpam o localStorage). */
export function recarregarPreferencias() {
  atuais = ler()
  avisar()
}

function assinar(ouvinte) {
  ouvintes.add(ouvinte)

  return () => ouvintes.delete(ouvinte)
}

/** Se o tema da página é o Sóbrio (o de entrada). */
function temaSobrio() {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.dataset.tema === 'sobrio'
  )
}

/**
 * As preferências como valem na tela. No tema Sóbrio (o de entrada) não há
 * gatinho nem bordões: quem tinha o gatinho vê o lembrete (ou o relógio de
 * estudo, no modo estudo) e os bordões ficam quietos. A escolha guardada
 * não muda, e volta ao trocar de tema.
 */
let valendo = { de: null, sobrio: false, preferencias: null }

export function preferenciasNaTela() {
  const sobrio = temaSobrio()

  if (valendo.de !== atuais || valendo.sobrio !== sobrio) {
    valendo = {
      de: atuais,
      sobrio,
      preferencias: sobrio
        ? {
            ...atuais,
            bordoes: false,
            cantinho:
              atuais.cantinho === 'gatinho'
                ? atuais.objetivo === 'estudo'
                  ? 'relogio'
                  : 'lembrete'
                : atuais.cantinho,
          }
        : atuais,
    }
  }

  return valendo.preferencias
}

/** O tema trocou (ver config/tema.js): a tela relê as preferências. */
export const EVENTO_TEMA_APLICADO = 'my-study:tema-aplicado'

if (typeof window !== 'undefined') {
  window.addEventListener(EVENTO_TEMA_APLICADO, avisar)
}

export function usePreferencias() {
  return useSyncExternalStore(assinar, preferenciasNaTela)
}

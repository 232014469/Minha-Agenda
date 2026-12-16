import { APP } from '../../config/app'

/**
 * Relógio de estudo (pomodoro): foco e pausa do tamanho que a pessoa
 * escolher (25 e 5 min, se não escolheu) e, a cada 4 focos, uma pausa longa
 * (o triplo da pausa, no mínimo 15 min). O tempo é guardado como o momento
 * em que a etapa acaba (`fimEm`), então continua certo mesmo trocando de
 * tela ou recarregando a página. Os focos feitos voltam a zero a cada dia.
 *
 * As funções que dependem do tamanho das etapas recebem `duracoes` (ver
 * duracoesDe); sem ele, valem os tempos padrão.
 */
export const MINUTO = 60 * 1000

/** Opções de tempo de estudo (foco) e de descanso (pausa), em minutos. */
export const OPCOES_DE_FOCO = [15, 20, 25, 30, 40, 45, 50, 60, 90]
export const OPCOES_DE_PAUSA = [3, 5, 10, 15, 20]
export const PADRAO_DO_FOCO = 25
export const PADRAO_DA_PAUSA = 5

export const NOMES_DAS_ETAPAS = {
  foco: 'Foco',
  pausa: 'Pausa',
  pausaLonga: 'Pausa longa',
}

/** O tamanho de cada etapa, em milissegundos, pelos minutos escolhidos. */
export function duracoesDe(
  focoEmMinutos = PADRAO_DO_FOCO,
  pausaEmMinutos = PADRAO_DA_PAUSA,
) {
  return {
    foco: focoEmMinutos * MINUTO,
    pausa: pausaEmMinutos * MINUTO,
    pausaLonga: Math.max(15, pausaEmMinutos * 3) * MINUTO,
  }
}

const PADRAO = duracoesDe()

/** Os tempos padrão (25, 5 e 15 min), com o nome de cada etapa. */
export const ETAPAS = {
  foco: { nome: NOMES_DAS_ETAPAS.foco, duracao: PADRAO.foco },
  pausa: { nome: NOMES_DAS_ETAPAS.pausa, duracao: PADRAO.pausa },
  pausaLonga: { nome: NOMES_DAS_ETAPAS.pausaLonga, duracao: PADRAO.pausaLonga },
}

export const FOCOS_ATE_PAUSA_LONGA = 4

export const CHAVE_RELOGIO = `${APP.chaveDosDados}.relogio`

export function diaDe(quando) {
  const data = new Date(quando)

  return `${data.getFullYear()}-${data.getMonth() + 1}-${data.getDate()}`
}

export function novoRelogio(agora = Date.now(), duracoes = PADRAO) {
  return {
    etapa: 'foco',
    rodando: false,
    fimEm: null,
    restante: duracoes.foco,
    feitos: 0,
    dia: diaDe(agora),
  }
}

/** Quanto falta da etapa atual, em milissegundos. */
export function restanteDe(relogio, agora) {
  if (!relogio.rodando) return relogio.restante

  return Math.max(0, relogio.fimEm - agora)
}

export function iniciar(relogio, agora) {
  if (relogio.rodando) return relogio

  return { ...relogio, rodando: true, fimEm: agora + relogio.restante }
}

export function pausar(relogio, agora) {
  if (!relogio.rodando) return relogio

  return {
    ...relogio,
    rodando: false,
    fimEm: null,
    restante: restanteDe(relogio, agora),
  }
}

/** Volta a etapa atual para o começo, parada. */
export function reiniciar(relogio, duracoes = PADRAO) {
  return {
    ...relogio,
    rodando: false,
    fimEm: null,
    restante: duracoes[relogio.etapa],
  }
}

/**
 * Quantos minutos inteiros de foco já passaram na etapa atual (0 fora do
 * foco). É o que conta como tempo de estudo ao terminar, pular ou recomeçar
 * um foco.
 */
export function minutosDeFoco(relogio, agora, duracoes = PADRAO) {
  if (relogio.etapa !== 'foco') return 0

  const andou = duracoes.foco - restanteDe(relogio, agora)

  return Math.max(0, Math.floor(andou / MINUTO))
}

/**
 * Trocou o tamanho das etapas: a etapa parada e ainda não começada passa a
 * ter o tamanho novo; a que já andou (ou está rodando) segue como estava, e
 * as próximas já vêm com o tamanho novo.
 */
export function ajustarDuracoes(relogio, antes, depois) {
  if (relogio.rodando || relogio.restante !== antes[relogio.etapa]) {
    return relogio
  }

  return { ...relogio, restante: depois[relogio.etapa] }
}

/**
 * Passa para a próxima etapa, parada. `concluiu` diz se a etapa terminou de
 * verdade (só um foco terminado conta como feito; pular não conta).
 */
export function proximaEtapa(
  relogio,
  { concluiu = false, duracoes = PADRAO } = {},
) {
  let { feitos } = relogio
  let etapa = 'foco'

  if (relogio.etapa === 'foco') {
    if (concluiu) feitos += 1
    etapa =
      concluiu && feitos % FOCOS_ATE_PAUSA_LONGA === 0 ? 'pausaLonga' : 'pausa'
  }

  return {
    ...relogio,
    etapa,
    feitos,
    rodando: false,
    fimEm: null,
    restante: duracoes[etapa],
  }
}

/** Novo dia: os focos feitos voltam a zero. */
function virarODia(relogio, agora) {
  return relogio.dia === diaDe(agora)
    ? relogio
    : { ...relogio, feitos: 0, dia: diaDe(agora) }
}

/** Ajusta o relógio para agora: novo dia zera os focos; etapa vencida avança. */
export function atualizar(relogio, agora, duracoes = PADRAO) {
  let atual = virarODia(relogio, agora)

  if (atual.rodando && restanteDe(atual, agora) === 0) {
    atual = proximaEtapa(atual, { concluiu: true, duracoes })
  }

  return atual
}

/** "mm:ss" (arredondando para cima, para não mostrar 00:00 antes da hora). */
export function formatar(milissegundos) {
  const total = Math.ceil(milissegundos / 1000)
  const minutos = Math.floor(total / 60)
  const segundos = total % 60

  return `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`
}

/**
 * O relógio guardado. Só vira o dia: uma etapa que acabou com a página
 * fechada continua "rodando" com 00:00 e avança no primeiro segundo da tela
 * (que assim conta o foco terminado como tempo de estudo).
 */
export function lerRelogio(agora = Date.now(), duracoes = PADRAO) {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_RELOGIO) ?? 'null')

    if (salvo && NOMES_DAS_ETAPAS[salvo.etapa]) return virarODia(salvo, agora)
  } catch {
    // Guardado com defeito: começa do zero.
  }

  return novoRelogio(agora, duracoes)
}

export function salvarRelogio(relogio) {
  try {
    localStorage.setItem(CHAVE_RELOGIO, JSON.stringify(relogio))
  } catch {
    // Sem armazenamento: vale só até fechar a página.
  }
}

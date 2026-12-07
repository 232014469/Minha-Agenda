/**
 * Disponibilidade do grupo: cada membro marca as horas livres na semana
 * (blocos de 1 h, de segunda a domingo, das 7h às 23h). Daqui sai o mapa de
 * calor do grupo e os melhores horários para reunião e para atividades.
 */

export const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
export const DIAS_POR_EXTENSO = [
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
  'domingo',
]
export const HORAS = Array.from({ length: 16 }, (_, indice) => indice + 7)

export const chaveDaHora = (dia, hora) => `${dia}-${hora}`

/**
 * Quem está livre em cada bloco, contando só os membros (que não saíram) que
 * já preencheram. Devolve `{ porHora: Map(chave -> ids), preencheram }`.
 */
export function mapaDoGrupo(disponibilidade, membros) {
  const ativos = new Set(
    membros.filter((membro) => !membro.saiu).map((membro) => membro.id),
  )
  const preenchidas = disponibilidade.filter(
    (item) => ativos.has(item.id) && item.horas.length,
  )
  const porHora = new Map()

  for (const item of preenchidas) {
    for (const hora of item.horas) {
      if (!porHora.has(hora)) porHora.set(hora, [])
      porHora.get(hora).push(item.id)
    }
  }

  return { porHora, preencheram: preenchidas.map((item) => item.id) }
}

const faixa = (hora, horas) => `${hora}h–${hora + horas}h`

/**
 * Os melhores horários: blocos seguidos no mesmo dia com o máximo de gente
 * livre. `duracao`: quantas horas seguidas precisa (reunião: 1; atividade em
 * grupo: 2). Só vale bloco com pelo menos metade de quem preencheu (e 2
 * pessoas). Devolve até `quantos`, do melhor para o pior:
 * `{ dia, inicio, horas, pessoas: ids, texto }`.
 */
export function melhoresHorarios(
  { porHora, preencheram },
  { duracao = 1, quantos = 3 } = {},
) {
  const minimo = Math.max(2, Math.ceil(preencheram.length / 2))
  const candidatos = []

  for (let dia = 0; dia < DIAS.length; dia++) {
    for (const inicio of HORAS) {
      if (inicio + duracao > 23) continue

      // Quem está livre em todas as horas do bloco
      let pessoas = porHora.get(chaveDaHora(dia, inicio)) ?? []

      for (let hora = inicio + 1; hora < inicio + duracao; hora++) {
        const livres = porHora.get(chaveDaHora(dia, hora)) ?? []

        pessoas = pessoas.filter((id) => livres.includes(id))
      }
      if (pessoas.length < minimo) continue

      // Estica o bloco enquanto as mesmas pessoas continuam livres
      let horas = duracao

      while (
        inicio + horas < 23 &&
        pessoas.every((id) =>
          (porHora.get(chaveDaHora(dia, inicio + horas)) ?? []).includes(id),
        )
      ) {
        horas++
      }
      candidatos.push({ dia, inicio, horas, pessoas })
    }
  }

  // Mais gente primeiro; depois o bloco mais longo; depois o mais cedo
  candidatos.sort(
    (a, b) =>
      b.pessoas.length - a.pessoas.length ||
      b.horas - a.horas ||
      a.dia - b.dia ||
      a.inicio - b.inicio,
  )

  // Sem repetir pedaços do mesmo bloco
  const escolhidos = []

  for (const candidato of candidatos) {
    const sobrepoe = escolhidos.some(
      (outro) =>
        outro.dia === candidato.dia &&
        candidato.inicio < outro.inicio + outro.horas &&
        outro.inicio < candidato.inicio + candidato.horas,
    )

    if (!sobrepoe) escolhidos.push(candidato)
    if (escolhidos.length === quantos) break
  }

  return escolhidos.map((item) => ({
    ...item,
    texto: `${DIAS_POR_EXTENSO[item.dia]}, ${faixa(item.inicio, item.horas)}`,
  }))
}

/** As horas livres de um dia em faixas seguidas: `[{ de: 11, ate: 13 }]`. */
export function faixasDoDia(horas, dia) {
  const faixas = []

  for (const hora of HORAS) {
    if (!horas.has(chaveDaHora(dia, hora))) continue

    const ultima = faixas.at(-1)

    if (ultima && ultima.ate === hora) ultima.ate = hora + 1
    else faixas.push({ de: hora, ate: hora + 1 })
  }

  return faixas
}

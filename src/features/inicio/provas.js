import { ehConcluida, ehNaoRealizada } from '../agenda/agendaUtils'

/** A partir de quantas entregas pendentes um dia conta como cheio. */
export const ENTREGAS_DIA_CHEIO = 3
/** A partir de quantas provas uma semana vira "semana de provas". */
export const PROVAS_SEMANA_PESADA = 3

const DIA_MS = 24 * 60 * 60 * 1000
const DIAS_DA_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

export const ehProva = (tarefa) =>
  (tarefa.tipo ?? '').trim().toLowerCase().startsWith('prova')

const pendente = (tarefa) =>
  Boolean(tarefa.prazo) &&
  !ehConcluida(tarefa.status) &&
  !ehNaoRealizada(tarefa.status)

function diaSemHora(data) {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate())
}

function chaveDoDia(data) {
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')

  return `${data.getFullYear()}-${mes}-${dia}`
}

/** Segunda-feira da semana do dia. */
function inicioDaSemana(data) {
  const dia = diaSemHora(data)
  const deslocamento = (dia.getDay() + 6) % 7

  return new Date(dia.getTime() - deslocamento * DIA_MS)
}

/** "qua, 10/12". */
export function nomeDoDia(data) {
  const dd = String(data.getDate()).padStart(2, '0')
  const mm = String(data.getMonth() + 1).padStart(2, '0')

  return `${DIAS_DA_SEMANA[data.getDay()]}, ${dd}/${mm}`
}

const lista = (nomes) =>
  nomes.length <= 1
    ? (nomes[0] ?? '')
    : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`

/**
 * Tudo o que o painel de provas mostra, de hoje em diante:
 * - `dias`: cada dia com prova, com as provas, as outras entregas do mesmo
 *   dia e as da véspera;
 * - `alertas`: dia com mais de uma prova, dia cheio de entregas, entrega na
 *   véspera de prova e semana com muitas provas, na ordem das datas;
 * - `numeros`: provas nos próximos 7 e 30 dias e no total.
 */
export function panoramaDeProvas(tarefas, materias, agora = new Date()) {
  const hoje = diaSemHora(agora)
  const nomeDa = (id) =>
    materias.find((materia) => materia.id === id)?.nome ?? 'Sem matéria'
  const corDa = (id) =>
    materias.find((materia) => materia.id === id)?.cor ?? 'lilas'
  const comMateria = (tarefa) => ({
    ...tarefa,
    materiaNome: nomeDa(tarefa.materiaId),
    materiaCor: corDa(tarefa.materiaId),
  })

  const futuras = tarefas
    .filter((tarefa) => pendente(tarefa) && new Date(tarefa.prazo) >= hoje)
    .sort((a, b) => new Date(a.prazo) - new Date(b.prazo))
    .map(comMateria)

  const porDia = new Map()

  for (const tarefa of futuras) {
    const data = diaSemHora(new Date(tarefa.prazo))
    const chave = chaveDoDia(data)

    if (!porDia.has(chave)) porDia.set(chave, { chave, data, tarefas: [] })
    porDia.get(chave).tarefas.push(tarefa)
  }

  const distancia = (data) => Math.round((data - hoje) / DIA_MS)

  const dias = [...porDia.values()]
    .filter((dia) => dia.tarefas.some(ehProva))
    .map((dia) => {
      const vespera = chaveDoDia(new Date(dia.data.getTime() - DIA_MS))

      return {
        chave: dia.chave,
        data: dia.data,
        nome: nomeDoDia(dia.data),
        dias: distancia(dia.data),
        provas: dia.tarefas.filter(ehProva),
        outras: dia.tarefas.filter((tarefa) => !ehProva(tarefa)),
        vespera: (porDia.get(vespera)?.tarefas ?? []).filter(
          (tarefa) => !ehProva(tarefa),
        ),
      }
    })

  const alertas = []

  for (const dia of porDia.values()) {
    const provas = dia.tarefas.filter(ehProva)
    const nome = nomeDoDia(dia.data)

    if (provas.length >= 2) {
      alertas.push({
        tipo: 'mesmo-dia',
        data: dia.data,
        titulo: `${provas.length} provas no mesmo dia`,
        detalhe: `${nome}: ${lista(provas.map((prova) => prova.materiaNome))}`,
      })
    }

    const soProvas = provas.length === dia.tarefas.length

    if (
      dia.tarefas.length >= ENTREGAS_DIA_CHEIO &&
      !(provas.length >= 2 && soProvas)
    ) {
      alertas.push({
        tipo: 'dia-cheio',
        data: dia.data,
        titulo: `${dia.tarefas.length} entregas no mesmo dia`,
        detalhe: `${nome}${
          provas.length
            ? `, com ${provas.length} ${provas.length === 1 ? 'prova' : 'provas'}`
            : ''
        }`,
      })
    }
  }

  for (const dia of dias) {
    if (dia.vespera.length) {
      alertas.push({
        tipo: 'vespera',
        data: new Date(dia.data.getTime() - DIA_MS),
        titulo: 'Entrega na véspera de prova',
        detalhe: `${lista(dia.vespera.map((tarefa) => tarefa.titulo))} na véspera da prova de ${lista(
          [...new Set(dia.provas.map((prova) => prova.materiaNome))],
        )} (${dia.nome})`,
      })
    }
  }

  const porSemana = new Map()

  for (const dia of dias) {
    const segunda = inicioDaSemana(dia.data).getTime()

    porSemana.set(segunda, (porSemana.get(segunda) ?? 0) + dia.provas.length)
  }

  for (const [segunda, total] of porSemana) {
    if (total >= PROVAS_SEMANA_PESADA) {
      const inicio = new Date(segunda)
      const fim = new Date(segunda + 6 * DIA_MS)

      alertas.push({
        tipo: 'semana',
        data: inicio,
        titulo: `${total} provas na mesma semana`,
        detalhe: `De ${nomeDoDia(inicio)} a ${nomeDoDia(fim)}`,
      })
    }
  }

  alertas.sort((a, b) => a.data - b.data)

  const provas = futuras.filter(ehProva)

  return {
    dias,
    alertas,
    numeros: {
      semana: provas.filter(
        (prova) => distancia(diaSemHora(new Date(prova.prazo))) <= 6,
      ).length,
      mes: provas.filter(
        (prova) => distancia(diaSemHora(new Date(prova.prazo))) <= 30,
      ).length,
      total: provas.length,
    },
  }
}

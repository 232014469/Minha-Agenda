import { diaDe } from './gantt'
import { vivos } from './grupo'

/**
 * O engajamento de um integrante (só os líderes veem): tarefas dele, quantas
 * entregou no prazo, atrasos, participação nos recados, horas livres na
 * semana e a última contribuição registrada.
 */
export function engajamentoDe(id, grupo, hoje = new Date()) {
  const diaDeHoje = new Date(
    hoje.getFullYear(),
    hoje.getMonth(),
    hoje.getDate(),
  )
  const cartoes = vivos(grupo.cartoes)
  const dele = cartoes.filter((cartao) => cartao.responsaveis.includes(id))
  const feitas = dele.filter((cartao) => cartao.coluna === 'feito')
  const feitasComPrazo = feitas.filter((cartao) => diaDe(cartao.prazo))
  // No prazo: foi para o Feito até o fim do dia do prazo
  const noPrazo = feitasComPrazo.filter((cartao) => {
    const prazo = diaDe(cartao.prazo)
    const fimDoPrazo = new Date(
      prazo.getFullYear(),
      prazo.getMonth(),
      prazo.getDate() + 1,
    )

    return cartao.alteradoEm && cartao.alteradoEm < fimDoPrazo.getTime()
  })
  const atrasadas = dele.filter(
    (cartao) =>
      cartao.coluna !== 'feito' &&
      diaDe(cartao.prazo) &&
      diaDe(cartao.prazo) < diaDeHoje,
  )
  const doAutor = (lista) =>
    vivos(lista ?? []).filter((item) => item.autor === id)
  const recados = doAutor(grupo.recados)
  const respostas = doAutor(grupo.respostas)
  const criadas = doAutor(grupo.cartoes)
  const secoes = doAutor(grupo.secoes)
  const disponibilidade = (grupo.disponibilidade ?? []).find(
    (item) => item.id === id,
  )
  const datas = [
    ...[...recados, ...respostas, ...criadas, ...secoes].map(
      (item) => item.alteradoEm,
    ),
    disponibilidade?.alteradoEm ?? 0,
  ].filter(Boolean)

  return {
    tarefas: dele.length,
    feitas: feitas.length,
    fazendo: dele.filter((cartao) => cartao.coluna === 'fazendo').length,
    atrasadas: atrasadas.length,
    feitasComPrazo: feitasComPrazo.length,
    noPrazo: noPrazo.length,
    criadas: criadas.length,
    recados: recados.length,
    respostas: respostas.length,
    horasLivres: disponibilidade?.horas.length ?? 0,
    ultimaContribuicao: datas.length ? Math.max(...datas) : null,
  }
}

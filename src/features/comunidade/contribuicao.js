import { diaDe } from './gantt'
import { vivos } from './grupo'

/**
 * A contribuição de cada integrante, para o relatório que vai ao professor:
 * tarefas feitas (e a parte de cada um no total, dividindo as feitas em
 * dupla), quantas foram entregues no prazo, as atrasadas, as tarefas
 * criadas, os recados e respostas escritos e os votos nas enquetes.
 * "Entregue no prazo": marcada como feita até o fim do dia do prazo.
 */
export function contribuicaoDoGrupo(grupo, hoje = new Date()) {
  const meiaNoite = new Date(
    hoje.getFullYear(),
    hoje.getMonth(),
    hoje.getDate(),
  )
  const cartoes = vivos(grupo.cartoes ?? [])
  const feitas = cartoes.filter((cartao) => cartao.coluna === 'feito')
  const recados = vivos(grupo.recados ?? [])
  const respostas = vivos(grupo.respostas ?? [])
  const votos = vivos(grupo.votos ?? []).filter((voto) => voto.opcoes.length)

  return (grupo.membros ?? [])
    .filter((membro) => !membro.saiu)
    .map((membro) => {
      const deles = cartoes.filter((cartao) =>
        cartao.responsaveis.includes(membro.id),
      )
      const feitasDeles = deles.filter((cartao) => cartao.coluna === 'feito')
      const comPrazo = feitasDeles.filter((cartao) => diaDe(cartao.prazo))
      const noPrazo = comPrazo.filter((cartao) => {
        const fimDoPrazo = diaDe(cartao.prazo).getTime() + 86400000

        return (cartao.alteradoEm || 0) < fimDoPrazo
      })
      // Tarefa feita em dupla conta meia para cada um
      const parte = feitasDeles.reduce(
        (soma, cartao) => soma + 1 / Math.max(1, cartao.responsaveis.length),
        0,
      )

      return {
        membro,
        tarefas: deles.length,
        feitas: feitasDeles.length,
        parte: feitas.length ? Math.round((parte / feitas.length) * 100) : 0,
        noPrazo: noPrazo.length,
        comPrazo: comPrazo.length,
        pontualidade: comPrazo.length
          ? Math.round((noPrazo.length / comPrazo.length) * 100)
          : null,
        atrasadas: deles.filter(
          (cartao) =>
            cartao.coluna !== 'feito' &&
            diaDe(cartao.prazo) &&
            diaDe(cartao.prazo) < meiaNoite,
        ).length,
        criadas: cartoes.filter((cartao) => cartao.autor === membro.id).length,
        mensagens:
          recados.filter((recado) => recado.autor === membro.id).length +
          respostas.filter((resposta) => resposta.autor === membro.id).length,
        votos: votos.filter((voto) => voto.membro === membro.id).length,
      }
    })
}

/** A contribuição em texto (vai junto no "Copiar em texto"). */
export function textoDaContribuicao(contribuicao) {
  return [
    'Contribuição de cada integrante:',
    ...contribuicao.map(
      (item) =>
        `- ${item.membro.nome}: ${item.feitas} de ${item.tarefas} tarefas feitas (${item.parte}% do que o grupo entregou)` +
        (item.pontualidade === null
          ? ''
          : `, ${item.noPrazo}/${item.comPrazo} no prazo`) +
        (item.atrasadas ? `, ${item.atrasadas} atrasada(s)` : '') +
        `; criou ${item.criadas} tarefa(s), ${item.mensagens} recado(s)/resposta(s), votou em ${item.votos} enquete(s)`,
    ),
  ].join('\n')
}

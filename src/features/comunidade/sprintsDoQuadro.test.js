import { describe, expect, it } from 'vitest'
import {
  resumoDaSprint,
  sprintsEmOrdem,
  tarefasDoQuadro,
} from './sprintsDoQuadro'

const sprints = [
  { id: 's2', nome: 'Sprint 2', inicio: '2026-12-08', fim: '2026-12-14' },
  { id: 's1', nome: 'Sprint 1', inicio: '2026-12-01', fim: '2026-12-07' },
]
const cartao = (id, coluna, prazo = '') => ({ id, coluna, prazo })
const cartoes = [
  cartao('feita na 1', 'feito', '2026-12-03T23:59:00'),
  cartao('esquecida na 1', 'afazer', '2026-12-05T23:59:00'),
  cartao('da 2', 'fazendo', '2026-12-10T23:59:00'),
  cartao('sem prazo', 'afazer'),
]
const ids = (lista) =>
  lista.map(({ cartao, veioDe }) =>
    veioDe ? `${cartao.id} ← ${veioDe}` : cartao.id,
  )

describe('quadro por sprint', () => {
  it('a sprint de hoje é a atual; a passada vai para o histórico', () => {
    const ordem = sprintsEmOrdem(sprints, new Date(2026, 11, 9))

    expect(
      ordem.lista.map((item) => [item.sprint.nome, item.situacao]),
    ).toEqual([
      ['Sprint 1', 'encerrada'],
      ['Sprint 2', 'atual'],
    ])
    expect(ordem.indiceAtual).toBe(1)
    expect(ids(tarefasDoQuadro(cartoes, ordem, 1))).toEqual([
      'da 2',
      'esquecida na 1 ← Sprint 1',
      'sem prazo',
    ])
    expect(ids(tarefasDoQuadro(cartoes, ordem, 0))).toEqual([
      'feita na 1',
      'esquecida na 1',
    ])
    expect(resumoDaSprint(cartoes, ordem, 0)).toEqual({
      total: 2,
      feitas: 1,
      naoFeitas: 1,
    })
  })

  it('entre sprints, a próxima já é a atual; depois de todas, não há', () => {
    expect(sprintsEmOrdem(sprints, new Date(2026, 10, 20)).indiceAtual).toBe(0)
    expect(sprintsEmOrdem(sprints, new Date(2026, 11, 20)).indiceAtual).toBe(
      null,
    )
  })
})

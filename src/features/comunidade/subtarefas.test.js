import { describe, expect, it } from 'vitest'
import { GRUPO_VAZIO, validarGrupo, vivos } from './grupo'
import {
  apagarComSubtarefas,
  organizarSubtarefas,
  principaisPossiveis,
  progressoDas,
} from './subtarefas'

const tarefa = (id, extra = {}) => ({
  id,
  titulo: id,
  coluna: 'afazer',
  responsaveis: [],
  prazo: '',
  ...extra,
})

describe('subtarefas', () => {
  const cartoes = [
    tarefa('a'),
    tarefa('b2', { pai: 'a', coluna: 'feito' }),
    tarefa('b1', { pai: 'a' }),
    tarefa('c', { pai: 'some' }),
    tarefa('d', { pai: 'b1' }),
  ]

  it('separa as principais das subtarefas, em ordem de criação', () => {
    const { principais, filhas } = organizarSubtarefas(cartoes)

    // "c" perdeu a principal e "d" está presa a uma subtarefa: viram soltas
    expect(principais.map((cartao) => cartao.id)).toEqual(['a', 'c', 'd'])
    expect(filhas.get('a').map((cartao) => cartao.id)).toEqual(['b1', 'b2'])
    expect(progressoDas(filhas.get('a'))).toEqual({ feitas: 1, total: 2 })
  })

  it('só uma principal sem subtarefas de si pode virar subtarefa', () => {
    expect(principaisPossiveis(cartoes[0], cartoes)).toEqual([])
    expect(
      principaisPossiveis(tarefa('novo'), cartoes).map((cartao) => cartao.id),
    ).toEqual(['a', 'c', 'd'])
  })

  it('apagar a principal apaga as subtarefas', () => {
    const grupo = { ...GRUPO_VAZIO, cartoes }

    expect(
      vivos(apagarComSubtarefas(grupo, 'a', 5).cartoes).map((c) => c.id),
    ).toEqual(['c', 'd'])
  })

  it('o pai passa pela validação (e não aponta para si)', () => {
    const grupo = validarGrupo({
      ...GRUPO_VAZIO,
      cartoes: [
        tarefa('a'),
        tarefa('b', { pai: 'a' }),
        tarefa('e', { pai: 'e' }),
      ],
    })

    expect(grupo.cartoes.map((cartao) => cartao.pai)).toEqual([
      undefined,
      'a',
      undefined,
    ])
  })
})

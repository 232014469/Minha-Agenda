import { describe, expect, it } from 'vitest'
import { GRUPO_VAZIO, validarGrupo, vivos } from './grupo'
import {
  acompanharPrincipal,
  apagarComSubtarefas,
  encaixarNoPeriodo,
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

  it('encaixa a subtarefa no período da principal', () => {
    const periodo = { de: '2026-12-08', ate: '2026-12-16' }
    const datas = (sub) => [sub.inicio, sub.prazo.slice(0, 10)]

    // Passou do fim: volta, mantendo os 3 dias
    expect(
      datas(
        encaixarNoPeriodo(
          { inicio: '2026-12-15', prazo: '2026-12-18T23:59:00' },
          periodo,
        ),
      ),
    ).toEqual(['2026-12-13', '2026-12-16'])
    // Começa antes: avança
    expect(
      datas(
        encaixarNoPeriodo(
          { inicio: '2026-12-05', prazo: '2026-12-09T23:59:00' },
          periodo,
        ),
      ),
    ).toEqual(['2026-12-08', '2026-12-09'])
    // Maior que a principal: fica do tamanho dela
    expect(
      datas(
        encaixarNoPeriodo(
          { inicio: '2026-12-01', prazo: '2026-12-30T23:59:00' },
          periodo,
        ),
      ),
    ).toEqual(['2026-12-08', '2026-12-16'])
    // Já cabe: não muda nada
    const cabe = { inicio: '2026-12-09', prazo: '2026-12-10T23:59:00' }

    expect(encaixarNoPeriodo(cabe, periodo)).toBe(cabe)
  })

  it('as subtarefas andam junto com a principal e se encaixam no período novo', () => {
    const pai = tarefa('front', {
      inicio: '2026-12-08',
      prazo: '2026-12-16T23:59:00',
    })
    const grupo = {
      ...GRUPO_VAZIO,
      cartoes: [
        pai,
        tarefa('login', {
          pai: 'front',
          inicio: '2026-12-08',
          prazo: '2026-12-10T23:59:00',
        }),
        tarefa('perfil', {
          pai: 'front',
          inicio: '2026-12-12',
          prazo: '2026-12-16T23:59:00',
        }),
      ],
    }
    const datasDe = (atual) =>
      Object.fromEntries(
        atual.cartoes.map((cartao) => [
          cartao.id,
          `${cartao.inicio}→${cartao.prazo.slice(5, 10)}`,
        ]),
      )

    // Andou 3 dias inteira: as subtarefas também
    const andou = acompanharPrincipal(
      grupo,
      pai,
      { ...pai, inicio: '2026-12-11', prazo: '2026-12-19T23:59:00' },
      1,
    )

    expect(datasDe(andou)).toMatchObject({
      login: '2026-12-11→12-13',
      perfil: '2026-12-15→12-19',
    })

    // Encurtou o fim: a que passou volta para dentro
    const encurtou = acompanharPrincipal(
      grupo,
      pai,
      { ...pai, prazo: '2026-12-13T23:59:00' },
      1,
    )

    expect(datasDe(encurtou)).toMatchObject({
      login: '2026-12-08→12-10',
      perfil: '2026-12-09→12-13',
    })
  })

  it('a sprint guarda a cor escolhida (só as da paleta)', () => {
    const grupo = validarGrupo({
      ...GRUPO_VAZIO,
      sprints: [
        {
          id: 's1',
          nome: 'S1',
          inicio: '2026-12-01',
          fim: '2026-12-07',
          cor: 'azul',
        },
        {
          id: 's2',
          nome: 'S2',
          inicio: '2026-12-08',
          fim: '2026-12-14',
          cor: 'roxo-neon',
        },
      ],
    })

    expect(grupo.sprints.map((sprint) => sprint.cor)).toEqual([
      'azul',
      undefined,
    ])
  })
})

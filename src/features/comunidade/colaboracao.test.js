import { describe, expect, it } from 'vitest'
import { cargaPorMembro, nivelDaCarga, sprintDoPrazo } from './cargaDoGrupo'
import { contribuicaoDoGrupo, textoDaContribuicao } from './contribuicao'
import { opcoesDeHorario, resultadoDaEnquete, votar } from './enquetes'
import { GRUPO_VAZIO, validarGrupo } from './grupo'

const membros = [
  { id: 'ana', nome: 'Ana', cor: 'lilas' },
  { id: 'bia', nome: 'Bia', cor: 'azul' },
  { id: 'caio', nome: 'Caio', cor: 'verde' },
]
const sprint = {
  id: 's1',
  nome: 'Sprint 1',
  inicio: '2026-12-01',
  fim: '2026-12-13',
}
const tarefa = (id, responsaveis, coluna, prazo, extra = {}) => ({
  id,
  titulo: id,
  responsaveis,
  coluna,
  prazo,
  ...extra,
})

describe('carga de cada um', () => {
  const cartoes = [
    tarefa('a', ['ana'], 'afazer', '2026-12-05T23:59:00'),
    tarefa('b', ['ana'], 'fazendo', '2026-12-10T23:59:00'),
    tarefa('c', ['ana', 'bia'], 'afazer', '2026-12-12T23:59:00'),
    tarefa('d', ['bia'], 'feito', '2026-12-08T23:59:00'),
    tarefa('e', ['caio'], 'afazer', '2026-12-20T23:59:00'),
  ]

  it('conta as abertas na sprint (ou todas)', () => {
    const naSprint = cargaPorMembro(cartoes, membros, sprint)

    expect([...naSprint]).toEqual([
      ['ana', 3],
      ['bia', 1],
      ['caio', 0],
    ])
    expect(cargaPorMembro(cartoes, membros).get('caio')).toBe(1)
    expect(nivelDaCarga(naSprint, 'ana')).toBe('pesada')
    expect(nivelDaCarga(naSprint, 'caio')).toBe('leve')
    expect(nivelDaCarga(naSprint, 'bia')).toBe('')
    expect(sprintDoPrazo([sprint], '2026-12-13T23:59:00').id).toBe('s1')
    expect(sprintDoPrazo([sprint], '2026-12-14')).toBeNull()
  })
})

describe('enquetes', () => {
  const recado = {
    id: 'r1',
    enquete: {
      opcoes: [
        { id: 'o1', texto: 'quinta 19h' },
        { id: 'o2', texto: 'sexta 14h' },
      ],
    },
  }

  it('um voto por pessoa: troca, tira e conta', () => {
    let votos = [votar(recado, [], 'ana', 'o1')]

    votos = [...votos, votar(recado, votos, 'bia', 'o1')]
    // Ana muda de ideia: troca (é de uma opção só)
    votos = [votar(recado, votos, 'ana', 'o2'), votos[1]]

    const resultado = resultadoDaEnquete(recado, votos, 'ana')

    expect(resultado.votaram).toBe(2)
    expect(resultado.meu).toEqual(['o2'])
    expect(
      resultado.opcoes.map((opcao) => [opcao.id, opcao.ids, opcao.porcento]),
    ).toEqual([
      ['o1', ['bia'], 50],
      ['o2', ['ana'], 50],
    ])
    // Tocar de novo tira o voto
    expect(votar(recado, votos, 'ana', 'o2').opcoes).toEqual([])
  })

  it('com várias escolhas, soma as opções', () => {
    const varias = { ...recado, enquete: { ...recado.enquete, varias: true } }
    const primeiro = votar(varias, [], 'ana', 'o1')

    expect(votar(varias, [primeiro], 'ana', 'o2').opcoes).toEqual(['o1', 'o2'])
  })

  it('a enquete e os votos passam pela validação', () => {
    const grupo = validarGrupo({
      ...GRUPO_VAZIO,
      recados: [
        {
          id: 'r1',
          texto: 'Quando?',
          autor: 'ana',
          enquete: {
            opcoes: [
              { id: 'o1', texto: 'A' },
              { id: 'o2', texto: 'B' },
              { id: 'o3', texto: '' },
            ],
          },
        },
        {
          id: 'r2',
          texto: 'Só uma opção',
          autor: 'ana',
          enquete: { opcoes: [{ id: 'o1', texto: 'A' }] },
        },
      ],
      votos: [
        { id: 'r1~ana', recado: 'r1', membro: 'ana', opcoes: ['o1', 7] },
        { id: 'x', recado: 'r1' },
      ],
    })

    expect(grupo.recados[0].enquete.opcoes.map((opcao) => opcao.id)).toEqual([
      'o1',
      'o2',
    ])
    expect(grupo.recados[1].enquete).toBeUndefined()
    expect(grupo.votos.map((voto) => voto.opcoes)).toEqual([['o1']])
  })
})

describe('contribuição de cada integrante', () => {
  const hoje = new Date(2026, 11, 10)
  const noDia = (texto) => new Date(`${texto}T15:00:00`).getTime()
  const grupo = {
    membros,
    cartoes: [
      // Ana: uma no prazo, uma atrasada (feita depois do prazo)
      tarefa('a', ['ana'], 'feito', '2026-12-05T23:59:00', {
        alteradoEm: noDia('2026-12-05'),
        autor: 'ana',
      }),
      tarefa('b', ['ana'], 'feito', '2026-12-05T23:59:00', {
        alteradoEm: noDia('2026-12-07'),
        autor: 'ana',
      }),
      // Em dupla: meia para cada
      tarefa('c', ['ana', 'bia'], 'feito', '2026-12-08T23:59:00', {
        alteradoEm: noDia('2026-12-08'),
        autor: 'bia',
      }),
      tarefa('d', ['caio'], 'afazer', '2026-12-08T23:59:00', { autor: 'ana' }),
    ],
    recados: [{ id: 'r1', autor: 'bia', texto: 'oi' }],
    respostas: [{ id: 'x', recado: 'r1', autor: 'caio', texto: 'oi' }],
    votos: [{ id: 'r1~caio', recado: 'r1', membro: 'caio', opcoes: ['o1'] }],
  }

  it('conta feitas, a parte de cada um, pontualidade e participação', () => {
    const contribuicao = contribuicaoDoGrupo(grupo, hoje)
    const resumo = contribuicao.map((item) => [
      item.membro.id,
      item.feitas,
      item.parte,
      item.pontualidade,
      item.atrasadas,
      item.criadas,
      item.mensagens,
      item.votos,
    ])

    expect(resumo).toEqual([
      ['ana', 3, 83, 67, 0, 3, 0, 0],
      ['bia', 1, 17, 100, 0, 1, 1, 0],
      ['caio', 0, 0, null, 1, 0, 1, 1],
    ])
    expect(textoDaContribuicao(contribuicao)).toContain(
      '- Ana: 3 de 3 tarefas feitas (83% do que o grupo entregou), 2/3 no prazo',
    )
  })
})

describe('horários para a enquete', () => {
  it('um bloco comprido vira opções de 2 horas', () => {
    const tarde = ['2-14', '2-15', '2-16', '2-17', '2-18', '2-19']
    const grupo = {
      membros,
      disponibilidade: [
        { id: 'ana', horas: tarde },
        { id: 'bia', horas: tarde },
      ],
    }

    expect(opcoesDeHorario(grupo)).toEqual([
      'quarta, 14h–16h',
      'quarta, 16h–18h',
      'quarta, 18h–20h',
    ])
  })
})

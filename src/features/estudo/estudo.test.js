import { describe, expect, it } from 'vitest'
import {
  ajustarDia,
  apagarMateria,
  apagarParte,
  balancoDoEstudo,
  blocosDasHorasLivres,
  horasLivresDosBlocos,
  desempenhoDoEstudo,
  diasParaAProva,
  dominioDe,
  estadoVazio,
  NIVEIS,
  diasPorMateria,
  montarCronograma,
  periodosDoDia,
  registrarParte,
  topicosComSituacao,
  nivelDaNota,
  nivelMedio,
  notaDoNivel,
  porcento,
  registrarNota,
  segundaDe,
  somarTempo,
  textoDoTempo,
  situacaoDoTopico,
  textoDoDesempenho,
  topicosDoTexto,
  validarEstudo,
} from './estudo'

// 2026-12-14 é uma segunda-feira
const HOJE = '2026-12-16'

function estadoDeExemplo() {
  const estado = estadoVazio()

  estado.materias = [
    {
      id: 'port',
      nome: 'Português',
      cor: 'azul',
      peso: 3,
      topicos: [
        { id: 'p1', nome: 'Crase' },
        { id: 'p2', nome: 'Concordância' },
        { id: 'p3', nome: 'Regência' },
      ],
    },
    {
      id: 'mat',
      nome: 'Matemática',
      cor: 'verde',
      peso: 1,
      topicos: [
        { id: 'm1', nome: 'Porcentagem' },
        { id: 'm2', nome: 'Juros' },
      ],
    },
  ]
  // Seg, qua e sex: dois blocos à noite
  estado.horarios.semana[1] = ['19:00', '20:00']
  estado.horarios.semana[3] = ['19:00', '20:00']
  estado.horarios.semana[5] = ['19:00', '20:00']

  return estado
}

describe('tópicos colados do edital', () => {
  it('tira numeração e marcadores, um por linha ou por ponto e vírgula', () => {
    expect(
      topicosDoTexto(
        '1. Compreensão de textos.\n1.2 Ortografia; 2) Crase\n- Pontuação\n• crase\n\n a) Regência',
      ),
    ).toEqual([
      'Compreensão de textos',
      'Ortografia',
      'Crase',
      'Pontuação',
      'Regência',
    ])
  })
})

describe('horas livres viram blocos', () => {
  it('cada trecho livre é dividido em blocos do tamanho escolhido', () => {
    // Livre das 19h às 22h e das 8h às 9h
    expect(blocosDasHorasLivres([19, 20, 21, 8], 60)).toEqual([
      '08:00',
      '19:00',
      '20:00',
      '21:00',
    ])
    expect(blocosDasHorasLivres([19, 20, 21], 90)).toEqual(['19:00', '20:30'])
    // O que sobra, menor que um bloco, fica de fora
    expect(blocosDasHorasLivres([19, 20], 45)).toEqual(['19:00', '19:45'])
    expect(blocosDasHorasLivres([8], 120)).toEqual([])
  })

  it('quem tinha só os blocos ganha as horas que eles ocupavam', () => {
    expect(horasLivresDosBlocos(['19:00', '20:30'], 90)).toEqual([19, 20, 21])

    const estado = validarEstudo({
      horarios: { minutos: 60, semana: [[], ['19:00', '20:00']] },
    })

    expect(estado.horarios.livres[1]).toEqual([19, 20])
    expect(estado.horarios.semana[1]).toEqual(['19:00', '20:00'])
  })

  it('com horas pintadas, os blocos saem delas', () => {
    const estado = validarEstudo({
      horarios: {
        minutos: 30,
        livres: [[], [7, 7, 30, 'x', 8]],
        semana: [[], ['23:00']],
      },
    })

    expect(estado.horarios.livres[1]).toEqual([7, 8])
    expect(estado.horarios.semana[1]).toEqual([
      '07:00',
      '07:30',
      '08:00',
      '08:30',
    ])
  })
})

describe('níveis de domínio', () => {
  it('cada nível fica guardado como nota e as notas antigas viram nível', () => {
    expect(NIVEIS.map((item) => item.nome)).toEqual([
      'Iniciante',
      'Básico',
      'Intermediário',
      'Avançado',
      'Dominado',
    ])
    expect(notaDoNivel(4)).toBe(8)
    expect([0, 2, 3, 5, 6, 7, 8, 9, 10].map(nivelDaNota)).toEqual([
      1, 1, 2, 3, 3, 4, 4, 5, 5,
    ])
    expect(nivelMedio(7.5)).toBe(3.8)
    expect(nivelMedio(null)).toBeNull()
  })

  it('o nível marcado diz quando o tópico volta', () => {
    const volta = (nivel) =>
      situacaoDoTopico([{ dia: HOJE, nota: notaDoNivel(nivel) }], HOJE).proxima

    expect([1, 2, 3, 4, 5].map(volta)).toEqual([
      '2026-12-17',
      '2026-12-18',
      '2026-12-20',
      '2026-12-23',
      '2026-12-30',
    ])
  })
})

describe('domínio e revisões', () => {
  it('as notas mais novas valem mais', () => {
    expect(dominioDe([])).toBeNull()
    expect(
      dominioDe([
        { dia: '2026-12-01', nota: 2 },
        { dia: '2026-12-05', nota: 6 },
        { dia: '2026-12-09', nota: 9 },
      ]),
    ).toBe(6.8)
  })

  it('nota alta espaça a próxima revisão', () => {
    const boa = situacaoDoTopico([{ dia: '2026-12-10', nota: 9 }], HOJE)
    const ruim = situacaoDoTopico([{ dia: '2026-12-10', nota: 3 }], HOJE)

    expect(boa).toMatchObject({
      status: 'dominado',
      proxima: '2026-12-24',
      vencida: false,
    })
    expect(ruim).toMatchObject({
      status: 'revisao',
      proxima: '2026-12-12',
      vencida: true,
    })
    expect(situacaoDoTopico([], HOJE).status).toBe('novo')
  })
})

describe('cronograma: uma matéria por dia', () => {
  const cronograma = (estado, de = HOJE, ate = HOJE) =>
    montarCronograma(estado, { de, ate, hoje: HOJE })

  it('blocos seguidos viram um período, e o dia todo é de uma matéria', () => {
    expect(periodosDoDia(['19:00', '20:00', '22:00'], 60)).toEqual([
      { inicio: '19:00', fim: '21:00', blocos: 2 },
      { inicio: '22:00', fim: '23:00', blocos: 1 },
    ])

    const [periodo] = cronograma(estadoDeExemplo())

    expect(periodo).toMatchObject({ inicio: '19:00', fim: '21:00', blocos: 2 })
    // A mais importante, nunca estudada
    expect(periodo.materia.id).toBe('port')
    expect(periodo.motivo.longo).toBe(
      'ainda não estudada · matéria muito importante',
    )
    // Uma sugestão por bloco, na ordem do edital
    expect(periodo.sugestoes.map((item) => item.topico.id)).toEqual([
      'p1',
      'p2',
    ])
    expect(periodo.sugestoes[0].motivo.curto).toBe('Primeiro estudo')
  })

  it('as matérias se revezam entre os dias', () => {
    const periodos = cronograma(estadoDeExemplo(), HOJE, '2026-12-21')

    expect(
      periodos.map((periodo) => [periodo.dia, periodo.materia.id]),
    ).toEqual([
      ['2026-12-16', 'port'],
      ['2026-12-18', 'mat'],
      ['2026-12-21', 'port'],
    ])
    expect(
      diasPorMateria(periodos).map((item) => [item.materia.id, item.dias]),
    ).toEqual([
      ['port', 2],
      ['mat', 1],
    ])
  })

  it('revisões vencidas puxam a matéria e vêm primeiro nas sugestões', () => {
    let estado = estadoDeExemplo()

    estado = registrarNota(estado, {
      dia: '2026-12-13',
      topico: 'm2',
      nota: notaDoNivel(1),
    })
    estado = registrarNota(estado, {
      dia: '2026-12-14',
      topico: 'p1',
      nota: notaDoNivel(4),
    })

    const [periodo] = cronograma(estado)

    expect(periodo.materia.id).toBe('mat')
    expect(periodo.motivo.curto).toBe('1 revisão vencida')
    expect(periodo.sugestoes[0]).toMatchObject({ tipo: 'revisao' })
    expect(periodo.sugestoes[0].topico.id).toBe('m2')
    expect(periodo.sugestoes[0].motivo.longo).toBe('Revisão atrasada há 2 dias')
  })

  it('o que ficou em estudo é o primeiro sugerido na próxima vez da matéria', () => {
    let estado = estadoDeExemplo()

    estado = registrarParte(estado, {
      dia: '2026-12-14',
      hora: '19:00',
      topico: 'p2',
    })

    const proximo = cronograma(estado, HOJE, '2026-12-25').find(
      (periodo) => periodo.materia?.id === 'port',
    )

    expect(proximo.motivo.longo).toContain('continuar Concordância')
    expect(proximo.sugestoes.map((item) => item.tipo)).toEqual([
      'continuar',
      'novo',
    ])
  })

  it('a matéria escolhida à mão (ou o dia livre) vale por cima do rodízio', () => {
    let estado = estadoDeExemplo()

    estado = ajustarDia(estado, HOJE, 'mat')
    expect(cronograma(estado)[0]).toMatchObject({ manual: true })
    expect(cronograma(estado)[0].materia.id).toBe('mat')

    estado = ajustarDia(estado, HOJE, 'livre')
    expect(cronograma(estado)[0]).toMatchObject({ livre: true })

    estado = ajustarDia(estado, HOJE, null)
    expect(estado.ajustes).toEqual({})
  })

  it('dias passados mostram o que foi registrado e o que ficou para trás', () => {
    let estado = estadoDeExemplo()

    estado = registrarNota(estado, {
      dia: '2026-12-14',
      hora: '20:00',
      topico: 'p1',
      nota: 8,
    })

    const [segunda, quarta] = cronograma(estado, '2026-12-14', HOJE)

    expect(segunda).toMatchObject({ feito: true, inicio: '19:00' })
    expect(segunda.registros[0]).toMatchObject({ tipo: 'concluido', nota: 8 })
    expect(quarta.dia).toBe(HOJE)

    const semNada = cronograma(estadoDeExemplo(), '2026-12-14', '2026-12-14')

    expect(semNada[0]).toMatchObject({ perdido: true })
    expect(balancoDoEstudo(semNada, '2026-12-14', HOJE)).toBe('bravo')
  })

  it('registro fora dos horários aparece num período avulso', () => {
    const estado = registrarNota(estadoDeExemplo(), {
      dia: '2026-12-15',
      topico: 'p2',
      nota: 6,
    })
    const periodos = cronograma(estado, '2026-12-15', '2026-12-15')

    expect(periodos).toHaveLength(1)
    expect(periodos[0]).toMatchObject({ avulso: true, feito: true })
  })

  it('o que já foi estudado hoje mantém a matéria e sai das sugestões', () => {
    let estado = estadoDeExemplo()

    estado = registrarNota(estado, {
      dia: HOJE,
      hora: '19:00',
      topico: 'm1',
      nota: notaDoNivel(3),
    })

    const [periodo] = cronograma(estado)

    expect(periodo.materia.id).toBe('mat')
    expect(periodo.motivo.curto).toBe('Já começou hoje')
    expect(periodo.sugestoes.map((item) => item.topico.id)).toEqual(['m2'])
  })
})

describe('em estudo: começado e não concluído', () => {
  it('não tem nível; concluir tira a parte do mesmo período', () => {
    let estado = estadoDeExemplo()
    const onde = { dia: HOJE, hora: '19:00', topico: 'p1' }

    estado = registrarParte(estado, onde)

    const [crase] = topicosComSituacao(estado, HOJE)

    expect(crase).toMatchObject({ status: 'emEstudo', dominio: null })

    estado = registrarNota(estado, { ...onde, nota: notaDoNivel(4) })
    expect(estado.parciais).toEqual([])
    expect(topicosComSituacao(estado, HOJE)[0].status).toBe('dominado')
  })

  it('entra no andamento e no histórico, sem contar como estudado', () => {
    let estado = estadoDeExemplo()

    estado = registrarParte(estado, {
      dia: '2026-12-14',
      hora: '19:00',
      topico: 'p1',
    })
    estado = registrarParte(estado, { dia: HOJE, hora: '19:00', topico: 'p1' })
    estado = apagarParte(estado, { dia: HOJE, hora: '19:00', topico: 'p1' })

    const { conteudo, historico } = desempenhoDoEstudo(estado, HOJE)

    expect(conteudo).toMatchObject({ emEstudo: 1, estudados: 0, novos: 4 })
    expect(historico).toEqual([
      expect.objectContaining({ tipo: 'parcial', nota: null }),
    ])
  })
})

describe('o que estava guardado antes', () => {
  it('a fila de tópicos de um bloco vira a matéria do dia', () => {
    const estado = validarEstudo({
      ...estadoDeExemplo(),
      ajustes: {
        [`${HOJE} 19:00`]: ['m1', 'p3'],
        [`${HOJE} 20:00`]: ['p1'],
        '2026-12-18 19:00': 'livre',
        '2026-12-21': 'port',
        '2026-12-22': 'nao-existe',
      },
    })

    expect(estado.ajustes).toEqual({ [HOJE]: 'mat', '2026-12-21': 'port' })
  })
})

describe('balanço do dia de estudo', () => {
  it('tudo, faltou ou bravo, como nas entregas', () => {
    const bloco = (feito) => ({ dia: '2026-12-14', feito })

    expect(
      balancoDoEstudo([bloco(true), bloco(true)], '2026-12-14', HOJE),
    ).toBe('tudo')
    expect(
      balancoDoEstudo(
        [bloco(true), bloco(false), bloco(false)],
        '2026-12-14',
        HOJE,
      ),
    ).toBe('bravo')
    expect(balancoDoEstudo([], '2026-12-14', HOJE)).toBeNull()
    expect(balancoDoEstudo([bloco(false)], '2026-12-20', HOJE)).toBeNull()
  })
})

describe('notas, matérias e validação', () => {
  it('registrar de novo no mesmo bloco troca a nota', () => {
    let estado = estadoDeExemplo()
    const nota = { dia: HOJE, hora: '19:00', topico: 'p1' }

    estado = registrarNota(estado, { ...nota, nota: 4 })
    estado = registrarNota(estado, { ...nota, nota: 7.3 })

    expect(estado.notas).toEqual([[HOJE, '19:00', 'p1', 7.5]])
  })

  it('apagar a matéria leva junto os registros e os dias dela', () => {
    let estado = estadoDeExemplo()

    estado = registrarNota(estado, { dia: HOJE, topico: 'm1', nota: 5 })
    estado = registrarParte(estado, { dia: HOJE, topico: 'm2' })
    estado = ajustarDia(estado, HOJE, 'mat')
    estado = apagarMateria(estado, 'mat')

    expect(estado.materias).toHaveLength(1)
    expect(estado.notas).toEqual([])
    expect(estado.parciais).toEqual([])
    expect(estado.ajustes).toEqual({})
  })

  it('o que vem com forma errada é descartado', () => {
    const estado = validarEstudo({
      objetivo: { nome: 'TRT', tipo: 'xadrez', data: 'amanhã' },
      materias: [
        {
          id: 'a',
          nome: 'Direito',
          peso: 9,
          topicos: [{ id: 't', nome: 'Prazos' }],
        },
        { id: '???', nome: 'Inválida' },
      ],
      horarios: { minutos: 37, semana: [['25:00', '08:00', '08:00']] },
      ajustes: { 'ontem 19:00': 't', '2026-12-16 19:00': 'nao-existe' },
      parciais: [
        ['2026-12-16', '', 't'],
        ['hoje', '', 't'],
        ['2026-12-16', '', 'x'],
      ],
      notas: [
        ['2026-12-16', '', 't', 11],
        ['2026-12-16', '', 't', 6],
      ],
    })

    expect(estado.objetivo).toMatchObject({
      nome: 'TRT',
      tipo: 'concurso',
      data: '',
    })
    expect(estado.materias).toHaveLength(1)
    expect(estado.materias[0]).toMatchObject({ peso: 1, cor: 'azul' })
    expect(estado.horarios.minutos).toBe(60)
    expect(estado.horarios.semana[0]).toEqual(['08:00'])
    expect(estado.ajustes).toEqual({})
    expect(estado.notas).toEqual([['2026-12-16', '', 't', 6]])
    expect(estado.parciais).toEqual([['2026-12-16', '', 't']])
    expect(validarEstudo(null)).toEqual(estadoVazio())
  })
})

describe('desempenho', () => {
  it('resume por matéria, aponta os fracos e monta as semanas', () => {
    let estado = estadoDeExemplo()

    estado.objetivo.nome = 'TRT 2027'
    estado.objetivo.data = '2027-03-01'
    estado = registrarNota(estado, {
      dia: '2026-12-14',
      hora: '19:00',
      topico: 'p1',
      nota: 9,
    })
    estado = registrarNota(estado, {
      dia: '2026-12-14',
      hora: '20:00',
      topico: 'm1',
      nota: 4,
    })
    estado = registrarNota(estado, { dia: '2026-12-02', topico: 'p2', nota: 6 })

    const resultado = desempenhoDoEstudo(estado, HOJE)

    expect(resultado.geral).toMatchObject({
      media: 6.3,
      notas: 3,
      estudados: 3,
      topicos: 5,
      dominados: 1,
    })
    expect(resultado.porMateria[0]).toMatchObject({
      dominio: 7.5,
      estudados: 2,
      total: 3,
    })
    expect(resultado.fracos.map((topico) => topico.id)).toEqual(['m1', 'p2'])
    expect(resultado.conteudo).toMatchObject({
      total: 5,
      novos: 2,
      estudados: 3,
      revisados: 0,
      soUmaVez: 3,
      dominados: 1,
      revisao: 2,
    })
    expect(resultado.porMateria[1].andamento).toMatchObject({
      total: 2,
      estudados: 1,
    })
    expect(resultado.semanas).toHaveLength(8)
    expect(resultado.semanas[7]).toMatchObject({
      inicio: '2026-12-14',
      quantas: 2,
    })
    expect(resultado.historico[0].topico.id).toBe('m1')
    expect(resultado.geral).toMatchObject({ estudos: 3, revisoes: 0 })
    expect(diasParaAProva(estado, HOJE)).toBe(75)
    const texto = textoDoDesempenho(estado, HOJE)

    expect(texto).toContain(
      'Conteúdo estudado: 60% (3 de 5 tópicos; 1 dominado)',
    )
    expect(texto).toContain('Português: 67% estudado, 0% revisado, nível 3,8')
  })

  it('revisado é o estudado que voltou a ter nota depois', () => {
    let estado = estadoDeExemplo()

    estado = registrarNota(estado, { dia: '2026-12-01', topico: 'p1', nota: 5 })
    estado = registrarNota(estado, { dia: '2026-12-08', topico: 'p1', nota: 7 })
    estado = registrarNota(estado, { dia: '2026-12-10', topico: 'p2', nota: 6 })

    const { conteudo } = desempenhoDoEstudo(estado, HOJE)

    expect(conteudo).toMatchObject({ estudados: 2, revisados: 1, soUmaVez: 1 })

    // A primeira nota de cada tópico é o estudo; só a seguinte é revisão
    const { historico, geral } = desempenhoDoEstudo(estado, HOJE)

    expect(historico.map((item) => [item.topico.id, item.tipo])).toEqual([
      ['p2', 'estudo'],
      ['p1', 'revisao'],
      ['p1', 'estudo'],
    ])
    expect(geral).toMatchObject({ estudos: 2, revisoes: 1 })
    expect(porcento(conteudo.estudados, conteudo.total)).toBe(40)
    expect(porcento(conteudo.revisados, conteudo.estudados)).toBe(50)
    expect(porcento(1, 0)).toBe(0)
  })

  it('a semana começa na segunda', () => {
    expect(segundaDe('2026-12-20')).toBe('2026-12-14')
    expect(segundaDe('2026-12-14')).toBe('2026-12-14')
  })
})

describe('tempo de estudo (relógio)', () => {
  it('soma os minutos de cada dia e entra no desempenho', () => {
    let estado = estadoDeExemplo()

    estado = somarTempo(estado, HOJE, 25)
    estado = somarTempo(estado, HOJE, 25)
    estado = somarTempo(estado, '2026-12-14', 90)
    estado = somarTempo(estado, '2026-12-01', 30)
    estado = somarTempo(estado, HOJE, 0)

    expect(estado.tempo).toEqual({
      '2026-12-16': 50,
      '2026-12-14': 90,
      '2026-12-01': 30,
    })

    const { tempo, semanas } = desempenhoDoEstudo(estado, HOJE)

    expect(tempo).toEqual({ hoje: 50, semana: 140, total: 170 })
    expect(semanas[7].minutos).toBe(140)
    expect(semanas[5].minutos).toBe(30)
    expect(textoDoDesempenho(estado, HOJE)).toContain(
      'Tempo de estudo: 2 h 20 nesta semana, 2 h 50 no total',
    )
  })

  it('o tempo em palavras', () => {
    expect(textoDoTempo(45)).toBe('45 min')
    expect(textoDoTempo(120)).toBe('2 h')
    expect(textoDoTempo(65)).toBe('1 h 05')
  })

  it('tempo com forma errada é descartado', () => {
    expect(
      validarEstudo({
        tempo: {
          '2026-12-16': 40,
          ontem: 10,
          '2026-12-15': -3,
          '2026-12-14': 2000,
        },
      }).tempo,
    ).toEqual({ '2026-12-16': 40 })
  })
})

import { describe, expect, it } from 'vitest'
import {
  ajustarBloco,
  apagarMateria,
  apagarTopico,
  balancoDoEstudo,
  blocosDasHorasLivres,
  horasLivresDosBlocos,
  desempenhoDoEstudo,
  diasParaAProva,
  dominioDe,
  estadoVazio,
  NIVEIS,
  blocosPorMateria,
  montarCronograma,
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

describe('cronograma (rodízio)', () => {
  it('começa pelos tópicos novos da matéria mais importante e alterna', () => {
    const blocos = montarCronograma(estadoDeExemplo(), {
      de: HOJE,
      ate: HOJE,
      hoje: HOJE,
    })

    expect(blocos.map((bloco) => bloco.hora)).toEqual(['19:00', '20:00'])
    expect(blocos[0].topico.id).toBe('p1')
    // Não repete a matéria em seguida no mesmo dia
    expect(blocos[1].materia.id).toBe('mat')
    expect(blocos.every((bloco) => bloco.tipo === 'novo')).toBe(true)
  })

  it('cada tópico do bloco diz por que o rodízio o escolheu', () => {
    let estado = estadoDeExemplo()

    estado = registrarNota(estado, {
      dia: '2026-12-13',
      hora: '19:00',
      topico: 'm2',
      nota: notaDoNivel(1),
    })

    const blocos = montarCronograma(estado, { de: HOJE, ate: HOJE, hoje: HOJE })
    const [revisao, novo] = blocos.map((bloco) => bloco.fila[0].motivo)

    expect(revisao).toEqual({
      curto: 'Revisão atrasada',
      longo: 'Revisão atrasada há 2 dias',
    })
    expect(novo).toEqual({
      curto: 'Primeiro estudo',
      longo: 'Primeiro estudo · matéria muito importante',
    })
    expect(
      blocosPorMateria(blocos).map((item) => [item.materia.id, item.blocos]),
    ).toEqual([
      ['mat', 1],
      ['port', 1],
    ])
  })

  it('revisão vencida vem antes dos tópicos novos', () => {
    let estado = estadoDeExemplo()

    estado = registrarNota(estado, {
      dia: '2026-12-14',
      hora: '19:00',
      topico: 'm2',
      nota: 3,
    })

    const [primeiro] = montarCronograma(estado, {
      de: HOJE,
      ate: HOJE,
      hoje: HOJE,
    })

    expect(primeiro).toMatchObject({ tipo: 'revisao' })
    expect(primeiro.topico.id).toBe('m2')
  })

  it('não repete o tópico enquanto a revisão dele não vence', () => {
    const blocos = montarCronograma(estadoDeExemplo(), {
      de: HOJE,
      ate: '2026-12-18',
      hoje: HOJE,
    })
    const ids = blocos.map((bloco) => bloco.topico?.id)

    // 4 blocos, 5 tópicos novos: nenhum repete
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('o ajuste à mão vale por cima do rodízio', () => {
    let estado = estadoDeExemplo()

    estado = ajustarBloco(estado, `${HOJE} 19:00`, 'm2')
    estado = ajustarBloco(estado, `${HOJE} 20:00`, 'livre')

    const blocos = montarCronograma(estado, { de: HOJE, ate: HOJE, hoje: HOJE })

    expect(blocos[0]).toMatchObject({ manual: true })
    expect(blocos[0].topico.id).toBe('m2')
    expect(blocos[1]).toMatchObject({ livre: true, manual: true })
  })

  it('dias passados mostram o que foi registrado e o que ficou para trás', () => {
    let estado = estadoDeExemplo()

    estado = registrarNota(estado, {
      dia: '2026-12-14',
      hora: '19:00',
      topico: 'p1',
      nota: 8,
    })

    const blocos = montarCronograma(estado, {
      de: '2026-12-14',
      ate: '2026-12-14',
      hoje: HOJE,
    })

    expect(blocos[0]).toMatchObject({ feito: true, nota: 8 })
    expect(blocos[1]).toMatchObject({ perdido: true })
    expect(balancoDoEstudo(blocos, '2026-12-14', HOJE)).toBe('faltou')
  })

  it('nota registrada fora dos horários aparece como avulsa', () => {
    const estado = registrarNota(estadoDeExemplo(), {
      dia: '2026-12-15',
      topico: 'p2',
      nota: 6,
    })
    const blocos = montarCronograma(estado, {
      de: '2026-12-15',
      ate: '2026-12-15',
      hoje: HOJE,
    })

    expect(blocos).toHaveLength(1)
    expect(blocos[0]).toMatchObject({ avulso: true, nota: 6 })
  })
})

describe('fila de tópicos num bloco', () => {
  it('a pessoa junta tópicos no bloco, cada um com a sua nota', () => {
    let estado = estadoDeExemplo()
    const chave = `${HOJE} 19:00`

    estado = ajustarBloco(estado, chave, ['p2', 'p3'])

    let [bloco] = montarCronograma(estado, { de: HOJE, ate: HOJE, hoje: HOJE })

    expect(bloco.fila.map((item) => item.topico.id)).toEqual(['p2', 'p3'])
    expect(bloco).toMatchObject({ manual: true, feito: false })

    // Só deu tempo da crase: o bloco ainda não está feito
    estado = registrarNota(estado, {
      dia: HOJE,
      hora: '19:00',
      topico: 'p2',
      nota: 9,
    })
    ;[bloco] = montarCronograma(estado, { de: HOJE, ate: HOJE, hoje: HOJE })
    expect(bloco.fila.map((item) => item.nota)).toEqual([9, undefined])
    expect(bloco).toMatchObject({ feito: false, tipo: 'novo' })

    estado = registrarNota(estado, {
      dia: HOJE,
      hora: '19:00',
      topico: 'p3',
      nota: 5,
    })
    ;[bloco] = montarCronograma(estado, { de: HOJE, ate: HOJE, hoje: HOJE })
    expect(bloco).toMatchObject({ feito: true, tipo: 'feito' })
    expect(estado.notas).toHaveLength(2)
  })

  it('cada tópico da fila segue a sua própria revisão', () => {
    let estado = estadoDeExemplo()

    estado = ajustarBloco(estado, '2026-12-14 19:00', ['p2', 'p3'])
    estado = registrarNota(estado, {
      dia: '2026-12-14',
      hora: '19:00',
      topico: 'p2',
      nota: 9,
    })
    estado = registrarNota(estado, {
      dia: '2026-12-14',
      hora: '19:00',
      topico: 'p3',
      nota: 3,
    })

    // A regência (nota 3) volta logo; a crase (nota 9) só daqui a 14 dias
    const ids = montarCronograma(estado, {
      de: HOJE,
      ate: '2026-12-20',
      hoje: HOJE,
    }).flatMap((bloco) => bloco.fila?.map((item) => item.topico.id) ?? [])

    expect(ids[0]).toBe('p3')
    expect(ids).not.toContain('p2')
  })

  it('o rodízio não repete no dia um tópico que já está numa fila', () => {
    let estado = estadoDeExemplo()

    estado = ajustarBloco(estado, `${HOJE} 19:00`, ['m1', 'm2'])

    const [, segundo] = montarCronograma(estado, {
      de: HOJE,
      ate: HOJE,
      hoje: HOJE,
    })

    expect(['m1', 'm2']).not.toContain(segundo.topico.id)
  })

  it('a fila só junta tópicos de uma matéria: outra matéria é outro bloco', () => {
    let estado = estadoDeExemplo()

    estado = ajustarBloco(estado, `${HOJE} 19:00`, ['p1', 'm1', 'p2'])
    expect(estado.ajustes[`${HOJE} 19:00`]).toEqual(['p1', 'p2'])

    // O que já estava guardado (ou veio de outro aparelho) também
    expect(
      validarEstudo({
        ...estadoDeExemplo(),
        ajustes: { [`${HOJE} 20:00`]: ['m1', 'p3', 'm2'] },
      }).ajustes,
    ).toEqual({ [`${HOJE} 20:00`]: ['m1', 'm2'] })
  })

  it('notas de matérias diferentes no mesmo horário viram blocos separados', () => {
    let estado = estadoDeExemplo()
    const nota = (topico, valor) => ({
      dia: '2026-12-14',
      hora: '19:00',
      topico,
      nota: valor,
    })

    estado = registrarNota(estado, nota('p1', 9))
    estado = registrarNota(estado, nota('m1', 7))
    estado = registrarNota(estado, nota('p2', 7))

    const blocos = montarCronograma(estado, {
      de: '2026-12-14',
      ate: '2026-12-14',
      hoje: HOJE,
    })
    const as19 = blocos.filter((bloco) => bloco.hora === '19:00')

    expect(
      as19.map((bloco) => bloco.fila.map((item) => item.topico.id)),
    ).toEqual([['p1', 'p2'], ['m1']])
    // O bloco à parte não estava planejado: fica fora do balanço
    expect(as19[1].avulso).toBe(true)
    expect(balancoDoEstudo(blocos, '2026-12-14', HOJE)).toBe('faltou')
  })

  it('tirar um tópico tira das filas; fila vazia volta ao automático', () => {
    let estado = estadoDeExemplo()

    estado = ajustarBloco(estado, `${HOJE} 19:00`, ['p1', 'm1'])
    estado = ajustarBloco(estado, `${HOJE} 20:00`, ['m1'])
    estado = apagarTopico(estado, 'm1')

    expect(estado.ajustes).toEqual({ [`${HOJE} 19:00`]: ['p1'] })
    expect(
      ajustarBloco(estado, `${HOJE} 19:00`, []).ajustes[`${HOJE} 19:00`],
    ).toBe('livre')
  })

  it('ajuste antigo, de um tópico só, vira uma fila de um', () => {
    const estado = validarEstudo({
      ...estadoDeExemplo(),
      ajustes: {
        [`${HOJE} 19:00`]: 'p3',
        [`${HOJE} 20:00`]: ['p1', 'x', 'p1'],
      },
    })

    expect(estado.ajustes).toEqual({
      [`${HOJE} 19:00`]: ['p3'],
      [`${HOJE} 20:00`]: ['p1'],
    })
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

  it('apagar a matéria leva junto as notas e os ajustes dela', () => {
    let estado = estadoDeExemplo()

    estado = registrarNota(estado, { dia: HOJE, topico: 'm1', nota: 5 })
    estado = ajustarBloco(estado, `${HOJE} 19:00`, 'm2')
    estado = apagarMateria(estado, 'mat')

    expect(estado.materias).toHaveLength(1)
    expect(estado.notas).toEqual([])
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

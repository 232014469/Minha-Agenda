// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { lerAtestado } from '../../features/grade/horarios'
import {
  lerHistorico,
  lerHistoricoGeral,
} from '../../features/materias/historico'
import { linhasDoPdf } from './linhasDoPdf'

// O mesmo caminho do app (textoDoPdf), sem o "trabalhador" do navegador
async function textoDe(nome) {
  const dados = new Uint8Array(
    readFileSync(new URL(`./exemplos/${nome}`, import.meta.url)),
  )
  const tarefa = getDocument({ data: dados, verbosity: 0 })
  const documento = await tarefa.promise
  const paginas = []

  for (let numero = 1; numero <= documento.numPages; numero += 1) {
    const pagina = await documento.getPage(numero)

    paginas.push(linhasDoPdf((await pagina.getTextContent()).items))
  }

  await tarefa.destroy()
  return paginas.join('\n')
}

const item = (str, x, y, width = str.length * 4) => ({
  str,
  transform: [8, 0, 0, 8, x, y],
  width,
  height: 8,
})

describe('o texto de uma página de PDF', () => {
  it('junta os pedaços da mesma altura numa linha, de cima para baixo', () => {
    const itens = [
      item('segunda', 40, 700),
      item('linha', 72, 700.4),
      item('primeira', 40, 712),
    ]

    expect(linhasDoPdf(itens)).toBe('primeira\nsegunda linha')
  })

  it('separa colunas distantes com mais de um espaço', () => {
    const itens = [item('FGA0003', 40, 700), item('APR', 300, 700)]

    expect(linhasDoPdf(itens)).toMatch(/^FGA0003\s{2,}APR$/)
  })

  it('ignora pedaços vazios', () => {
    expect(linhasDoPdf([item(' ', 40, 700), item('oi', 50, 700)])).toBe('oi')
  })
})

describe('do PDF do SIGAA até o app', () => {
  it('o atestado de matrícula vira as turmas com horário', async () => {
    const lido = lerAtestado(await textoDe('atestado.pdf'))

    expect(lido.periodo).toBe('2026.2')
    expect(lido.turmas.map((turma) => turma.codigo)).toEqual([
      'FGA0003',
      'FGA0312',
      'MAT0038',
    ])
    expect(lido.turmas[1].nome).toMatch(/desenvolvimento de software/i)
    expect(lido.turmas.every((turma) => turma.horarios.length)).toBe(true)
  })

  it('o histórico marca as aprovadas e lê as pendentes', async () => {
    const texto = await textoDe('historico.pdf')
    const { cursadas, doCurso } = lerHistorico(texto)

    expect(doCurso).toBe(true)
    expect(cursadas).toEqual(
      expect.arrayContaining(['CIC0004', 'FGA0146', 'MAT0025']),
    )
    for (const codigo of ['FGA0161', 'MAT0026', 'FGA0003']) {
      expect(cursadas).not.toContain(codigo)
    }
    expect(lerHistoricoGeral(texto).pendentes.length).toBeGreaterThan(0)
  })
})

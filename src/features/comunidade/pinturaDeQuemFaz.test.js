import { describe, expect, it } from 'vitest'
import { iniciaisDe, pinturaDaBarra, quemFaz } from './pinturaDeQuemFaz'

const membros = [
  { id: 'ana', nome: 'Ana', cor: 'lilas' },
  { id: 'bia', nome: 'Bia', cor: 'azul' },
  { id: 'caio', nome: 'Caio', cor: 'verde' },
  { id: 'duda', nome: 'Duda', cor: 'rosa', saiu: true },
]
const tipo = (responsaveis) => quemFaz({ responsaveis }, membros).tipo

describe('quem faz a tarefa (barras do Gantt)', () => {
  it('separa uma pessoa, algumas, o grupo todo e ninguém', () => {
    expect(tipo(['ana'])).toBe('um')
    expect(tipo(['ana', 'bia'])).toBe('varios')
    // Quem saiu não conta: Ana, Bia e Caio são o grupo todo
    expect(tipo(['ana', 'bia', 'caio', 'duda'])).toBe('grupo')
    expect(tipo(['duda'])).toBe('ninguem')
  })

  it('a barra tem uma cor só: listrada em andamento, tracejada sem ninguém', () => {
    expect(
      pinturaDaBarra(quemFaz({ responsaveis: ['ana', 'bia'] }, membros), true)
        .className,
    ).toBe('pintura-fazendo pintura-neutra')
    expect(
      pinturaDaBarra(quemFaz({ responsaveis: [] }, membros)).className,
    ).toBe('pintura-ninguem')
  })

  it('as iniciais de quem faz', () => {
    expect(iniciaisDe('Maria Clara Souza')).toBe('MC')
    expect(iniciaisDe('  bia ')).toBe('B')
  })
})

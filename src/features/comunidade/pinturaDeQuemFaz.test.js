import { describe, expect, it } from 'vitest'
import { pinturaDaBarra, quemFaz } from './pinturaDeQuemFaz'

const membros = [
  { id: 'ana', nome: 'Ana', cor: 'lilas' },
  { id: 'bia', nome: 'Bia', cor: 'azul' },
  { id: 'caio', nome: 'Caio', cor: 'verde' },
  { id: 'duda', nome: 'Duda', cor: 'rosa', saiu: true },
]
const tipo = (responsaveis) => quemFaz({ responsaveis }, membros).tipo

describe('quem faz a tarefa (cor das barras)', () => {
  it('separa uma pessoa, algumas, o grupo todo e ninguém', () => {
    expect(tipo(['ana'])).toBe('um')
    expect(tipo(['ana', 'bia'])).toBe('varios')
    // Quem saiu não conta: Ana, Bia e Caio são o grupo todo
    expect(tipo(['ana', 'bia', 'caio', 'duda'])).toBe('grupo')
    expect(tipo(['duda'])).toBe('ninguem')
  })

  it('pinta faixas com a cor de cada um', () => {
    const pintura = pinturaDaBarra(
      quemFaz({ responsaveis: ['ana', 'bia'] }, membros),
      true,
    )

    expect(pintura.className).toBe('pintura-fazendo pintura-varios')
    expect(pintura.style['--fundo-barra']).toBe(
      'linear-gradient(to bottom, var(--forte-lilas) 0.00% 50.00%, var(--forte-azul) 50.00% 100.00%)',
    )
  })
})

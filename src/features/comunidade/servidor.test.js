import { describe, expect, it } from 'vitest'
import { criarCofreDeTeste } from '../../sync/cofreDeTeste'
import {
  criarGrupo,
  entrarNoGrupo,
  gerarCodigo,
  guardarItem,
  lerCodigo,
  mandarMensagem,
} from './grupo'
import { sincronizarGrupo } from './servidor'

describe('grupo no servidor', () => {
  it('cria, outro membro entra e as mudanças dos dois se juntam', async () => {
    const cofre = criarCofreDeTeste()
    const codigo = lerCodigo(gerarCodigo())
    const daAna = criarGrupo('Projeto', { id: 'ana', nome: 'Ana' }, 1)

    await sincronizarGrupo({ codigo, local: daAna, cofre })

    // A Bia entra pelo código (só lê) e se coloca no grupo
    const lido = await sincronizarGrupo({ codigo, cofre })
    const daBia = mandarMensagem(
      entrarNoGrupo(lido, { id: 'bia', nome: 'Bia' }, 2),
      'bia',
      'Oi, gente!',
      3,
    )

    await sincronizarGrupo({ codigo, local: daBia, cofre })

    // A Ana, sem saber da Bia, cria uma tarefa: as duas coisas ficam
    const final = await sincronizarGrupo({
      codigo,
      local: guardarItem(daAna, 'cartoes', { id: 'c1', titulo: 'Slides' }, 4),
      cofre,
    })

    expect(final.membros.map((membro) => membro.nome)).toEqual(['Ana', 'Bia'])
    expect(final.mensagens[0].texto).toBe('Oi, gente!')
    expect(final.cartoes[0].titulo).toBe('Slides')
    // O servidor só guarda texto embaralhado
    expect([...cofre.banco.values()][0].dados).not.toContain('Slides')
  })

  it('código que não existe não acha grupo', async () => {
    const cofre = criarCofreDeTeste()

    expect(
      await sincronizarGrupo({ codigo: lerCodigo(gerarCodigo()), cofre }),
    ).toBeNull()
  })
})

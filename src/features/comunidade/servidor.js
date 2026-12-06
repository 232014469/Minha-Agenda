import { cofreSupabase } from '../../sync/cofre'
import { cifrar, decifrar, idDoCofre } from '../../sync/cripto'
import { CONTEXTO, mesclarGrupos, validarGrupo } from './grupo'

const mesmo = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Uma rodada com o servidor para um grupo (`codigo`: os 20 caracteres).
 * Lê o que está lá, junta com o que este aparelho tem (`local`) e grava se
 * algo daqui ainda não estava lá. Se outro membro gravar bem no meio, lê e
 * junta de novo. Sem `local` (entrando agora), só lê.
 *
 * Devolve o grupo juntado, ou `null` se não existe grupo com esse código.
 */
export async function sincronizarGrupo({
  codigo,
  local = null,
  cofre = cofreSupabase,
}) {
  const id = await idDoCofre(codigo, CONTEXTO)

  for (let tentativa = 0; tentativa < 4; tentativa++) {
    const remoto = await cofre.ler(id)

    if (!remoto) {
      if (!local) return null

      const versao = await cofre.salvar(
        id,
        await cifrar(local, codigo, CONTEXTO),
        0,
      )

      if (versao > 0) return validarGrupo(local)
      continue
    }

    const deLa = validarGrupo(await decifrar(remoto.dados, codigo, CONTEXTO))

    if (!local) return deLa

    const juntos = mesclarGrupos(local, deLa)

    if (mesmo(juntos, deLa)) return juntos

    const versao = await cofre.salvar(
      id,
      await cifrar(juntos, codigo, CONTEXTO),
      remoto.versao,
    )

    if (versao !== -1) return juntos
  }

  throw new Error('Muita gente mexendo ao mesmo tempo. Tente de novo.')
}

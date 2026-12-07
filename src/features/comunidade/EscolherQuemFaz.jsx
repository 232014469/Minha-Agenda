import { cargaPorMembro, nivelDaCarga } from './cargaDoGrupo'
import './colaboracao.css'

/**
 * "Quem faz", com quanto cada um já tem: ao lado de cada nome, as tarefas
 * abertas da pessoa na sprint da tarefa (ou todas as abertas, sem sprint),
 * para dividir de forma justa. Quem tem bem mais que os outros aparece em
 * destaque; quem tem menos, em verde.
 */
export function EscolherQuemFaz({
  membros,
  responsaveis,
  aoMudar,
  cartoes,
  periodo = null,
  ignorar = null,
}) {
  const carga = cargaPorMembro(
    cartoes.filter((cartao) => cartao.id !== ignorar),
    membros,
    periodo,
  )
  const onde = periodo ? `na ${periodo.nome}` : 'no total'

  return (
    <fieldset className="comu-quem">
      <legend>
        Quem faz{' '}
        <small className="quem-carga-dica">
          (tarefas abertas de cada um {onde})
        </small>
      </legend>
      {membros.map((membro) => {
        const abertas = carga.get(membro.id) ?? 0

        return (
          <label key={membro.id} className={`materia-cor-${membro.cor}`}>
            <input
              type="checkbox"
              checked={responsaveis.includes(membro.id)}
              onChange={() =>
                aoMudar(
                  responsaveis.includes(membro.id)
                    ? responsaveis.filter((id) => id !== membro.id)
                    : [...responsaveis, membro.id],
                )
              }
            />
            {membro.nome}
            <span
              className={`quem-carga ${nivelDaCarga(carga, membro.id)}`}
              title={`${abertas} ${abertas === 1 ? 'tarefa aberta' : 'tarefas abertas'} ${onde}`}
            >
              {abertas}
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}

import { situacaoDasFaltas, textoDasFaltas } from './faltas'
import './Faltas.css'

/**
 * Barra de faltas de uma matéria: horas faltadas em relação ao limite, com a
 * cor do nível (verde, amarelo, vermelho) e o texto do que ainda dá.
 *
 * `compacta` (no cartão do Dashboard): barra fina, números curtos e o texto
 * só quando está perto do limite; `extra` vai ao lado do nome.
 */
export default function BarraDeFaltas({
  materia,
  comNome = true,
  compacta = false,
  extra = null,
}) {
  const situacao = situacaoDasFaltas(materia)
  const { faltas, limite, nivel, percentual } = situacao
  const comTexto = !compacta || ['perigo', 'reprovado'].includes(nivel)

  return (
    <div
      className={`faltas-barra faltas-${nivel}${compacta ? ' compacta' : ''}`}
    >
      <div className="faltas-barra-topo">
        {comNome && <strong className="faltas-nome">{materia.nome}</strong>}
        {extra}
        <span className="faltas-numeros">
          {compacta ? `${faltas}/${limite} h` : `${faltas} de ${limite} h`}
        </span>
      </div>
      <div
        className="faltas-trilho"
        role="progressbar"
        aria-label={`Faltas em ${materia.nome}`}
        aria-valuemin={0}
        aria-valuemax={limite}
        aria-valuenow={Math.min(faltas, limite)}
        aria-valuetext={`${faltas} de ${limite} horas de falta`}
      >
        <span style={{ width: `${percentual}%` }} />
      </div>
      {comTexto && (
        <span className="faltas-texto">{textoDasFaltas(situacao)}</span>
      )}
    </div>
  )
}

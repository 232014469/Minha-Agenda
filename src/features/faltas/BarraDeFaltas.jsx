import { situacaoDasFaltas, textoDasFaltas } from './faltas'
import './Faltas.css'

/**
 * Barra de faltas de uma matéria: horas faltadas em relação ao limite, com a
 * cor do nível (verde, amarelo, vermelho) e o texto do que ainda dá.
 *
 * `compacta` (no cartão do Dashboard): barra fina e números curtos, todas
 * as linhas da mesma altura; perto do limite, os números ficam vermelhos
 * com um ⚠ (o texto vai no título, ao passar o mouse); `extra` vai ao lado
 * do nome.
 */
export default function BarraDeFaltas({
  materia,
  comNome = true,
  compacta = false,
  extra = null,
}) {
  const situacao = situacaoDasFaltas(materia)
  const { faltas, limite, nivel, percentual } = situacao
  const perto = ['perigo', 'reprovado'].includes(nivel)

  return (
    <div
      className={`faltas-barra faltas-${nivel}${compacta ? ' compacta' : ''}`}
    >
      <div className="faltas-barra-topo">
        {comNome && <strong className="faltas-nome">{materia.nome}</strong>}
        {extra}
        <span
          className="faltas-numeros"
          title={compacta && perto ? textoDasFaltas(situacao) : undefined}
        >
          {compacta && perto && <span aria-hidden="true">⚠ </span>}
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
      {!compacta ? (
        <span className="faltas-texto">{textoDasFaltas(situacao)}</span>
      ) : (
        perto && (
          <span className="faltas-so-leitor">{textoDasFaltas(situacao)}</span>
        )
      )}
    </div>
  )
}

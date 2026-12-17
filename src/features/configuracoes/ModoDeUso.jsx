import { useNavigate } from 'react-router'
import { mudarPreferencia, usePreferencias } from '../../shared/preferencias'

const MODOS_DE_USO = [
  {
    id: 'entregas',
    nome: 'Faculdade',
    dica: 'entregas, provas, faltas e notas',
  },
  {
    id: 'estudo',
    nome: 'Estudo para prova',
    dica: 'cronograma, revisões e acompanhamento',
  },
]

/**
 * Para que o app é usado: muda o menu e as telas. Os dados de um modo
 * ficam guardados quando se troca para o outro.
 */
export default function ModoDeUso({ aoTrocar }) {
  const { objetivo, cantinho } = usePreferencias()
  const navegar = useNavigate()

  return (
    <section
      className="secao-caixa config-secao"
      aria-labelledby="config-modo-titulo"
    >
      <h2 id="config-modo-titulo">Modo de uso</h2>
      <fieldset className="config-cantinho">
        <legend className="so-leitor">Modo de uso</legend>
        {MODOS_DE_USO.map((modo) => (
          <label key={modo.id} className="config-cantinho-opcao">
            <input
              type="radio"
              name="modo-de-uso"
              value={modo.id}
              checked={objetivo === modo.id}
              onChange={() => {
                mudarPreferencia('objetivo', modo.id)
                // No estudo, o relógio fica no lugar do lembrete
                if (modo.id === 'estudo' && cantinho === 'lembrete') {
                  mudarPreferencia('cantinho', 'relogio')
                }
                aoTrocar?.()
                navegar(modo.id === 'estudo' ? '/estudo' : '/dashboard')
              }}
            />
            <span>
              <strong>{modo.nome}</strong> <small>{modo.dica}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <p className="config-dica">
        Muda o menu e as telas; os dados de cada modo ficam guardados.
      </p>
    </section>
  )
}

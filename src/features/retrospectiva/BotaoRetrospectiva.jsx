import { useEffect, useRef, useState } from 'react'
import { nomeDoSemestre } from '../../dados/armazenamento'
import Retrospectiva from './Retrospectiva'
import {
  mesEmDestaque,
  mesesDoSemestre,
  nomeDoMes,
  semestreFinalizado,
} from './resumoDoSemestre'

/**
 * O botão "✨ Retrospectiva" do Dashboard. Durante o semestre, abre uma
 * listinha para escolher o mês; quando o semestre acaba (passou o último
 * prazo, mesmo que nem tudo tenha sido feito, ou todas as matérias foram
 * finalizadas), fica só a do semestre.
 */
export default function BotaoRetrospectiva({ materias, tarefas, semestre }) {
  const [escolhendo, setEscolhendo] = useState(false)
  const [recorte, setRecorte] = useState(null)
  const caixa = useRef(null)
  const agora = new Date()
  // Acabou: passou o último prazo ou todas as matérias foram finalizadas
  const finalizado =
    semestreFinalizado(tarefas, agora) ||
    (materias.length > 0 && materias.every((materia) => materia.finalizada))
  const meses = mesesDoSemestre(tarefas, agora)
  // No fim do mês (e nos primeiros dias do seguinte) o botão ganha nome e
  // abre direto a do mês; no resto do tempo é só o ✨
  const destaque = finalizado ? null : mesEmDestaque(meses, agora)
  const rotulo = finalizado
    ? 'Retrospectiva do semestre disponível'
    : destaque
      ? `Retrospectiva de ${nomeDoMes(destaque).split(' de ')[0].toLowerCase()} disponível`
      : null

  // Clicar fora (ou Esc) fecha a listinha
  useEffect(() => {
    if (!escolhendo) return undefined

    function fora(evento) {
      if (!caixa.current?.contains(evento.target)) setEscolhendo(false)
    }
    function tecla(evento) {
      if (evento.key === 'Escape') setEscolhendo(false)
    }

    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', tecla)

    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [escolhendo])

  function abrirSemestre() {
    setRecorte({
      tipo: 'semestre',
      semestre,
      titulo: `Semestre ${nomeDoSemestre(semestre)}`,
      arquivo: semestre,
    })
  }

  function abrirMes(mes) {
    setEscolhendo(false)
    setRecorte({
      tipo: 'mes',
      ano: mes.ano,
      mes: mes.mes,
      titulo: nomeDoMes(mes),
      curto: nomeDoMes(mes).split(' de ')[0].toLowerCase(),
      arquivo: `${mes.ano}-${String(mes.mes + 1).padStart(2, '0')}`,
    })
  }

  return (
    <span className="retro-escolha" ref={caixa}>
      <button
        type="button"
        className={`inicio-retro${rotulo ? ' com-nome' : ''}`}
        aria-label={rotulo ? undefined : 'Retrospectiva'}
        title={rotulo ? undefined : 'Retrospectiva do mês'}
        aria-haspopup={rotulo || !meses.length ? undefined : 'menu'}
        aria-expanded={rotulo || !meses.length ? undefined : escolhendo}
        onClick={() => {
          if (finalizado || !meses.length) abrirSemestre()
          else if (destaque) abrirMes(destaque)
          else setEscolhendo((aberto) => !aberto)
        }}
      >
        <span aria-hidden="true">✨</span>
        {rotulo && <span>{rotulo}</span>}
      </button>

      {escolhendo && (
        <div className="retro-meses" role="menu" aria-label="Escolha o mês">
          <p className="retro-meses-titulo">Retrospectiva do mês</p>
          {meses.map((mes) => (
            <button
              key={`${mes.ano}-${mes.mes}`}
              type="button"
              role="menuitem"
              onClick={() => abrirMes(mes)}
            >
              {nomeDoMes(mes)}
              {mes.atual && (
                <span className="retro-meses-agora">até agora</span>
              )}
            </button>
          ))}
          <p className="retro-meses-dica">
            A do semestre inteiro chega quando ele acabar.
          </p>
        </div>
      )}

      {recorte && (
        <Retrospectiva
          materias={materias}
          tarefas={tarefas}
          recorte={recorte}
          aoFechar={() => setRecorte(null)}
        />
      )}
    </span>
  )
}

import { useDados } from '../../dados/useDados'
import { codigosQueCumpre } from './finalizar'
import BarraDividida from '../../shared/components/BarraDividida'
import BarraProgresso from '../../shared/components/BarraProgresso'
import { cargaDoHistorico } from '../faltas/faltas'
import { nomeBonito } from './historico'
import { vagasDeOptativas } from './previsao'
import PrevisaoDoCurso from './PrevisaoDoCurso'

/** Uma cor para cada tipo de disciplina, a mesma da legenda e das barras. */
const TIPOS = {
  obrigatoria: { rotulo: 'Obrigatória', cor: 'azul' },
  optativa: { rotulo: 'Optativa', cor: 'amarelo' },
  eletiva: { rotulo: 'Eletiva', cor: 'verde' },
  complementar: { rotulo: 'Complementar', cor: 'lilas' },
}

const normalizar = (texto) =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()

/**
 * Progresso no curso, para qualquer curso: o que o histórico do SIGAA diz
 * sobre horas cumpridas, obrigatórias que faltam e disciplinas cursadas.
 * Sem a divisão por semestre, que o histórico não traz.
 */
export default function ProgressoNoCurso({
  progresso,
  importar,
  aoAbrirImportar,
  aoOcultar,
  aoCursar,
}) {
  const { materias } = useDados()
  const { curso, exigido, integralizado, pendentes, cursadas } = progresso
  // Cursando: as do semestre que ainda não foram finalizadas (pelo nome ou
  // pelo código, inclusive o da disciplina que ela cumpre por equivalência)
  const emCurso = materias.filter((materia) => !materia.finalizada)
  const nomesNoSemestre = new Set(
    emCurso.map((materia) => normalizar(materia.nome)),
  )
  const codigosNoSemestre = new Set(emCurso.flatMap(codigosQueCumpre))

  // Optativas: o que falta das horas optativas, em vagas de 60 h. As matérias
  // do semestre que não são obrigatórias pendentes ocupam as primeiras.
  const vagas = exigido
    ? vagasDeOptativas(
        Math.max(0, exigido.optativas - (integralizado?.optativas ?? 0)),
      )
    : []
  const faltamComplementares = exigido
    ? Math.max(0, exigido.complementares - (integralizado?.complementares ?? 0))
    : 0
  const optativasCursando = materias.filter(
    (materia) =>
      !materia.finalizada && cargaDoHistorico(progresso, materia.nome) === null,
  ).length

  return (
    <section className="secao-caixa fluxo" aria-labelledby="fluxo-titulo">
      <header className="fluxo-topo">
        <div>
          <h2 id="fluxo-titulo">Progresso no curso</h2>
          <p>{nomeBonito(curso)}</p>
          <div className="fluxo-topo-acoes">
            {!importar && (
              <button
                type="button"
                className="secao-botao fluxo-abrir-importar"
                onClick={aoAbrirImportar}
              >
                Atualizar pelo histórico
              </button>
            )}
            <button
              type="button"
              className="secao-botao fluxo-botao-claro fluxo-abrir-importar"
              onClick={aoOcultar}
            >
              Ocultar
            </button>
          </div>
        </div>
        {exigido && <PrevisaoDoCurso progresso={progresso} />}
        {exigido && (
          <div className="fluxo-progresso">
            <span>
              <strong>{integralizado?.total ?? 0}</strong> de {exigido.total} h
              cumpridas
            </span>
            <BarraProgresso
              concluidas={integralizado?.total ?? 0}
              total={exigido.total}
              rotulo="Horas cumpridas no curso"
            />
            <BarraDividida exigido={exigido} integralizado={integralizado} />
          </div>
        )}
      </header>

      {importar}

      <ul className="curso-legenda" aria-label="Cores">
        {['obrigatoria', 'optativa', 'eletiva'].map((tipo) => (
          <li key={tipo} className={`materia-cor-${TIPOS[tipo].cor}`}>
            {TIPOS[tipo].rotulo}
          </li>
        ))}
      </ul>

      <h3 className="curso-subtitulo">
        Obrigatórias que faltam <span>{pendentes.length}</span>
      </h3>
      {pendentes.length === 0 ? (
        <p className="curso-vazio">Nenhuma obrigatória pendente. 🎉</p>
      ) : (
        <ul className="curso-lista" aria-label="Obrigatórias que faltam">
          {pendentes.map((disciplina) => {
            const nome = nomeBonito(disciplina.nome)

            return (
              <li
                key={disciplina.codigo}
                className="curso-disciplina materia-cor-azul"
              >
                <span className="curso-cabeca">
                  <span className="fluxo-codigo">{disciplina.codigo}</span>
                  <span className="fluxo-creditos">{disciplina.ch} h</span>
                  <button
                    type="button"
                    className="curso-cursar"
                    aria-label={`Cursar ${nome} neste semestre`}
                    title="Cursar neste semestre"
                    onClick={() =>
                      aoCursar({
                        codigo: disciplina.codigo,
                        nome,
                        cargaHoraria: disciplina.ch,
                      })
                    }
                  >
                    +
                  </button>
                </span>
                <span className="curso-nome">{nome}</span>
                {(nomesNoSemestre.has(normalizar(nome)) ||
                  codigosNoSemestre.has(disciplina.codigo)) && (
                  <span className="fluxo-etiqueta">Cursando</span>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {vagas.length > 0 && (
        <>
          <h3 className="curso-subtitulo">
            Optativas que faltam <span>{vagas.length}</span>
          </h3>
          <ul className="curso-lista" aria-label="Optativas que faltam">
            {vagas.map((horas, indice) => {
              const nome = `Optativa ${indice + 1}`

              return (
                <li
                  key={nome}
                  className="curso-disciplina curso-optativa materia-cor-amarelo"
                >
                  <span className="curso-cabeca">
                    <span className="fluxo-codigo">{nome}</span>
                    <span className="fluxo-creditos">{horas} h</span>
                    <button
                      type="button"
                      className="curso-cursar"
                      aria-label={`Cursar ${nome} neste semestre`}
                      title="Cursar uma optativa neste semestre"
                      onClick={() =>
                        aoCursar({ codigo: '', nome: '', cargaHoraria: horas })
                      }
                    >
                      +
                    </button>
                  </span>
                  <span className="curso-nome">
                    Qualquer optativa do currículo
                  </span>
                  {indice < optativasCursando && (
                    <span className="fluxo-etiqueta">Cursando</span>
                  )}
                </li>
              )
            })}
          </ul>
          {faltamComplementares > 0 && (
            <p className="curso-vazio">
              E mais {faltamComplementares} h de atividades complementares.
            </p>
          )}
        </>
      )}

      {cursadas.length > 0 && (
        <details className="curso-cursadas">
          <summary>
            Cursadas <span>{cursadas.length}</span>
          </summary>
          <ul className="curso-lista" aria-label="Disciplinas cursadas">
            {cursadas.map((disciplina) => (
              <li
                key={disciplina.codigo}
                className={`curso-disciplina curso-cursada materia-cor-${
                  (TIPOS[disciplina.tipo] ?? TIPOS.obrigatoria).cor
                }`}
                title={(TIPOS[disciplina.tipo] ?? TIPOS.obrigatoria).rotulo}
              >
                <span className="curso-cabeca">
                  <span className="fluxo-codigo">{disciplina.codigo}</span>
                  <span className="fluxo-creditos">✓</span>
                </span>
                <span className="curso-nome">
                  {disciplina.nome ? nomeBonito(disciplina.nome) : '—'}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

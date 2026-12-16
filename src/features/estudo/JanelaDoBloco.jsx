import { useState } from 'react'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import { ajustarBloco, apagarNota, registrarNota } from './estudo'
import { alterarEstudo } from './estudoStore'
import { TIPOS_DO_BLOCO, formatarDia, quandoRevisar, virgula } from './textos'

/** Bolinha na cor da matéria. */
export function MarcaDaMateria({ materia }) {
  if (!materia) return null

  return (
    <span
      className={`estudo-marca materia-cor-${materia.cor}`}
      aria-hidden="true"
    />
  )
}

/** A nota de 0 a 10 (de meio em meio ponto), num controle deslizante. */
export function CampoDeNota({ valor, aoMudar, id }) {
  return (
    <div className="estudo-campo-nota">
      <label htmlFor={id}>Nota da revisão (0 a 10)</label>
      <div>
        <input
          id={id}
          type="range"
          min="0"
          max="10"
          step="0.5"
          value={valor}
          onChange={(evento) => aoMudar(Number(evento.target.value))}
        />
        <output htmlFor={id}>{virgula(valor)}</output>
      </div>
    </div>
  )
}

/** Os tópicos de todas as matérias, agrupados, para escolher um. */
export function EscolherTopico({ materias, valor, aoMudar, id, rotulo }) {
  return (
    <label className="campo" htmlFor={id}>
      {rotulo}
      <select
        id={id}
        value={valor}
        onChange={(evento) => aoMudar(evento.target.value)}
      >
        <option value="">Escolha um tópico…</option>
        {materias.map((materia) => (
          <optgroup key={materia.id} label={materia.nome}>
            {materia.topicos.map((topico) => (
              <option key={topico.id} value={topico.id}>
                {topico.nome}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  )
}

/** Cartão de um bloco do cronograma (no Início e no Cronograma). */
export function CartaoDoBloco({ bloco, aoAbrir, comDia = false }) {
  const rotulo = bloco.livre
    ? bloco.semTopico
      ? 'Sem tópico para estudar'
      : 'Livre'
    : bloco.perdido
      ? 'Não registrado'
      : bloco.topico?.nome

  return (
    <button
      type="button"
      className={`estudo-bloco${bloco.materia ? ` materia-cor-${bloco.materia.cor}` : ''}${
        bloco.feito ? ' feito' : ''
      }${bloco.livre ? ' livre' : ''}${bloco.perdido ? ' perdido' : ''}`}
      onClick={(evento) =>
        aoAbrir(bloco, evento.currentTarget.getBoundingClientRect())
      }
    >
      <span className="estudo-bloco-hora">
        {comDia && `${formatarDia(bloco.dia)} · `}
        {bloco.avulso ? 'Fora do horário' : bloco.hora}
        {bloco.manual && !bloco.feito && (
          <span className="estudo-bloco-manual" title="Mudado à mão">
            {' '}
            · à mão
          </span>
        )}
      </span>
      <span className="estudo-bloco-topico">{rotulo}</span>
      {bloco.materia && (
        <span className="estudo-bloco-materia">{bloco.materia.nome}</span>
      )}
      {bloco.feito ? (
        <span className="estudo-bloco-nota">Nota {virgula(bloco.nota)}</span>
      ) : (
        bloco.tipo && (
          <span className={`estudo-bloco-tipo ${bloco.tipo}`}>
            {TIPOS_DO_BLOCO[bloco.tipo]}
          </span>
        )
      )}
    </button>
  )
}

/**
 * Janela de um bloco: registrar a nota (de hoje ou de um dia que passou),
 * trocar o tópico, deixar o horário livre ou voltar ao rodízio automático.
 */
export function JanelaDoBloco({ bloco, origem, estado, hoje, aoFechar }) {
  const podeRegistrar = bloco.dia <= hoje
  const podeTrocar = bloco.dia >= hoje && !bloco.feito && !bloco.avulso
  const [topico, setTopico] = useState(bloco.topico?.id ?? '')
  const [nota, setNota] = useState(bloco.nota ?? 7)

  function salvarNota() {
    alterarEstudo((atual) =>
      registrarNota(atual, { dia: bloco.dia, hora: bloco.hora, topico, nota }),
    )
  }

  return (
    <JanelaNaPagina
      origem={origem}
      largura={380}
      rotulo="Bloco de estudo"
      className="estudo-janela"
      aoFechar={aoFechar}
    >
      {(fechar) => (
        <div className="estudo-janela-corpo">
          <header>
            <p className="estudo-janela-quando">
              {formatarDia(bloco.dia)}
              {bloco.hora && ` · ${bloco.hora}`}
              {bloco.tipo && !bloco.feito && ` · ${TIPOS_DO_BLOCO[bloco.tipo]}`}
            </p>
            <h2>
              <MarcaDaMateria materia={bloco.materia} />
              {bloco.topico?.nome ??
                (bloco.livre ? 'Horário livre' : 'Bloco não registrado')}
            </h2>
            {bloco.materia && (
              <p className="estudo-janela-materia">
                {bloco.materia.nome}
                {bloco.topico?.dominio !== null &&
                  bloco.topico?.dominio !== undefined &&
                  ` · domínio ${virgula(bloco.topico.dominio)} · ${quandoRevisar(
                    bloco.topico.proxima,
                    hoje,
                  )}`}
              </p>
            )}
          </header>

          {podeRegistrar && !bloco.livre && (
            <section className="estudo-janela-parte">
              <h3>{bloco.feito ? 'Nota registrada' : 'Como foi?'}</h3>
              {!bloco.topico && (
                <EscolherTopico
                  id="bloco-topico-estudado"
                  rotulo="O que você estudou"
                  materias={estado.materias}
                  valor={topico}
                  aoMudar={setTopico}
                />
              )}
              <CampoDeNota id="bloco-nota" valor={nota} aoMudar={setNota} />
              <div className="estudo-acoes">
                <button
                  type="button"
                  className="estudo-botao principal"
                  disabled={!topico}
                  onClick={() => fechar(salvarNota)}
                >
                  {bloco.feito ? 'Trocar a nota' : 'Registrar nota'}
                </button>
                {bloco.feito && (
                  <button
                    type="button"
                    className="estudo-botao"
                    onClick={() =>
                      fechar(() =>
                        alterarEstudo((atual) =>
                          apagarNota(atual, {
                            dia: bloco.dia,
                            hora: bloco.hora,
                            topico: bloco.topico?.id,
                          }),
                        ),
                      )
                    }
                  >
                    Apagar a nota
                  </button>
                )}
              </div>
            </section>
          )}

          {podeTrocar && (
            <section className="estudo-janela-parte">
              <h3>Mudar este bloco</h3>
              <EscolherTopico
                id="bloco-trocar-topico"
                rotulo="Estudar outro tópico"
                materias={estado.materias}
                valor={bloco.livre ? '' : (bloco.topico?.id ?? '')}
                aoMudar={(id) => {
                  if (!id) return
                  fechar(() =>
                    alterarEstudo((atual) =>
                      ajustarBloco(atual, bloco.chave, id),
                    ),
                  )
                }}
              />
              <div className="estudo-acoes">
                {!bloco.livre && (
                  <button
                    type="button"
                    className="estudo-botao"
                    onClick={() =>
                      fechar(() =>
                        alterarEstudo((atual) =>
                          ajustarBloco(atual, bloco.chave, 'livre'),
                        ),
                      )
                    }
                  >
                    Deixar livre
                  </button>
                )}
                {bloco.manual && (
                  <button
                    type="button"
                    className="estudo-botao"
                    onClick={() =>
                      fechar(() =>
                        alterarEstudo((atual) =>
                          ajustarBloco(atual, bloco.chave, null),
                        ),
                      )
                    }
                  >
                    Voltar ao automático
                  </button>
                )}
              </div>
            </section>
          )}

          <button
            type="button"
            className="estudo-fechar"
            aria-label="Fechar"
            onClick={() => fechar()}
          >
            ×
          </button>
        </div>
      )}
    </JanelaNaPagina>
  )
}

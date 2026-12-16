import { useEffect, useRef, useState } from 'react'
import { guardarItem } from './grupo'
import {
  DIAS,
  HORAS,
  chaveDaHora,
  faixasDoDia,
  mapaDoGrupo,
  melhoresHorarios,
} from './horariosLivres'
import './Disponibilidade.css'

/**
 * A grade da semana (dias nas colunas, de segunda a domingo; horas nas
 * linhas). `celula(dia, hora)` diz como pintar cada bloco; `eventos(dia,
 * hora)` (opcional) deixa clicar. Também é usada no modo estudo, com outras
 * `horas`.
 */
export function Grade({
  celula,
  eventos,
  aoDia,
  aoHora,
  rotulo,
  horas = HORAS,
}) {
  return (
    <div className="disp-grade" role="grid" aria-label={rotulo}>
      <span className="disp-canto" />
      {DIAS.map((dia, indice) =>
        aoDia ? (
          <button
            key={dia}
            type="button"
            className="disp-dia"
            title={`Marcar ou desmarcar ${dia} inteira`}
            onClick={() => aoDia(indice)}
          >
            {dia}
          </button>
        ) : (
          <span key={dia} className="disp-dia">
            {dia}
          </span>
        ),
      )}
      {horas.map((hora) => [
        aoHora ? (
          <button
            key={`h-${hora}`}
            type="button"
            className="disp-hora"
            title={`Marcar ou desmarcar ${hora}h em todos os dias`}
            onClick={() => aoHora(hora)}
          >
            {hora}h
          </button>
        ) : (
          <span key={`h-${hora}`} className="disp-hora">
            {hora}h
          </span>
        ),
        ...DIAS.map((_, dia) => {
          const { classe = '', estilo, conteudo, titulo } = celula(dia, hora)

          return eventos ? (
            <button
              key={chaveDaHora(dia, hora)}
              type="button"
              className={`disp-celula ${classe}`}
              style={estilo}
              title={titulo}
              aria-label={titulo}
              {...eventos(dia, hora)}
            >
              {conteudo}
            </button>
          ) : (
            <span
              key={chaveDaHora(dia, hora)}
              className={`disp-celula ${classe}`}
              style={estilo}
              title={titulo}
            >
              {conteudo}
            </span>
          )
        }),
      ])}
    </div>
  )
}

/**
 * Cada um preenche a sua: clique (ou arraste) nas horas em que está livre.
 * Clicar no dia ou na hora marca a coluna ou a linha inteira.
 */
export function MinhaDisponibilidade({ grupo, eu, mudar, aoFechar }) {
  const minha = (grupo.disponibilidade ?? []).find((item) => item.id === eu)
  const [horas, setHoras] = useState(() => new Set(minha?.horas ?? []))
  const pintando = useRef(null)

  useEffect(() => {
    const soltar = () => {
      pintando.current = null
    }

    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)

    return () => {
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', soltar)
    }
  }, [])

  const marcar = (chaves, livre) =>
    setHoras((atuais) => {
      const novas = new Set(atuais)

      for (const chave of chaves) {
        if (livre) novas.add(chave)
        else novas.delete(chave)
      }

      return novas
    })
  const alternarVarias = (chaves) =>
    marcar(chaves, !chaves.every((chave) => horas.has(chave)))

  return (
    <div className="disp">
      <h2>Minha disponibilidade</h2>
      <p className="comu-nota">
        Marque as horas em que você costuma estar livre na semana (clique ou
        arraste). O grupo usa isso para achar o melhor horário para reuniões e
        atividades.
      </p>
      <Grade
        rotulo="Minha disponibilidade na semana"
        celula={(dia, hora) => {
          const livre = horas.has(chaveDaHora(dia, hora))

          return {
            classe: livre ? 'livre' : '',
            titulo: `${DIAS[dia]} ${hora}h: ${livre ? 'livre' : 'ocupado'}`,
          }
        }}
        eventos={(dia, hora) => {
          const chave = chaveDaHora(dia, hora)

          return {
            'aria-pressed': horas.has(chave),
            onPointerDown: (evento) => {
              const livre = !horas.has(chave)

              // No toque, solta a "captura" para o arrasto passar às outras
              evento.currentTarget.releasePointerCapture?.(evento.pointerId)
              pintando.current = livre
              marcar([chave], livre)
            },
            onPointerEnter: () => {
              if (pintando.current !== null) marcar([chave], pintando.current)
            },
            onClick: (evento) => {
              // Pelo teclado
              if (evento.detail === 0) marcar([chave], !horas.has(chave))
            },
          }
        }}
        aoDia={(dia) =>
          alternarVarias(HORAS.map((hora) => chaveDaHora(dia, hora)))
        }
        aoHora={(hora) =>
          alternarVarias(DIAS.map((_, dia) => chaveDaHora(dia, hora)))
        }
      />
      <div className="comu-form-botoes">
        <button
          type="button"
          className="comu-link comu-perigo comu-secao-apagar"
          onClick={() => setHoras(new Set())}
        >
          Limpar
        </button>
        <button type="button" className="comu-botao" onClick={() => aoFechar()}>
          Cancelar
        </button>
        <button
          type="button"
          className="comu-botao comu-botao-forte"
          onClick={() =>
            aoFechar(() =>
              mudar((atual) =>
                guardarItem(atual, 'disponibilidade', {
                  id: eu,
                  horas: [...horas],
                }),
              ),
            )
          }
        >
          Salvar
        </button>
      </div>
    </div>
  )
}

/**
 * A disponibilidade de uma pessoa (no organograma), resumida: uma linha
 * por dia, com as faixas livres na cor dela e o horário escrito.
 */
export function DisponibilidadeIndividual({ grupo, membro }) {
  const horas = new Set(
    (grupo.disponibilidade ?? []).find((item) => item.id === membro.id)
      ?.horas ?? [],
  )
  const inicio = HORAS[0]
  const total = HORAS.length
  const pos = (hora) => `${((hora - inicio) / total) * 100}%`

  return (
    <section className={`disp disp-individual materia-cor-${membro.cor}`}>
      <h3>
        Disponibilidade
        {horas.size > 0 && <small> · {horas.size} h livres na semana</small>}
      </h3>
      {horas.size ? (
        <ul className="disp-semana">
          {DIAS.map((dia, indice) => {
            const faixas = faixasDoDia(horas, indice)

            return (
              <li key={dia}>
                <span className="disp-semana-dia">{dia}</span>
                <span className="disp-semana-trilho" aria-hidden="true">
                  {faixas.map((faixa) => (
                    <span
                      key={faixa.de}
                      style={{
                        left: pos(faixa.de),
                        width: pos(inicio + faixa.ate - faixa.de),
                      }}
                    />
                  ))}
                </span>
                <span className="disp-semana-texto">
                  {faixas.length
                    ? faixas
                        .map((faixa) => `${faixa.de}–${faixa.ate}h`)
                        .join(', ')
                    : '—'}
                </span>
              </li>
            )
          })}
          <li className="disp-semana-eixo" aria-hidden="true">
            <span />
            <span>
              <span style={{ left: 0 }}>7h</span>
              <span style={{ left: pos(12) }}>12h</span>
              <span style={{ left: pos(18) }}>18h</span>
              <span style={{ left: '100%' }}>23h</span>
            </span>
            <span />
          </li>
        </ul>
      ) : (
        <p className="comu-nota">
          Ainda não preencheu (fica no ícone 🗓️ ao lado dos recados).
        </p>
      )}
    </section>
  )
}

/**
 * Mapa de calor do grupo: quanto mais gente livre, mais forte a cor; e os
 * melhores horários para reunião (1 h) e para atividade em grupo (2 h).
 */
export function DisponibilidadeDoGrupo({ grupo }) {
  const membros = grupo.membros.filter((membro) => !membro.saiu)
  const mapa = mapaDoGrupo(grupo.disponibilidade ?? [], membros)
  const total = mapa.preencheram.length
  const nomeDe = (id) => membros.find((membro) => membro.id === id)?.nome ?? '?'
  const reunioes = melhoresHorarios(mapa, { duracao: 1 })
  const atividades = melhoresHorarios(mapa, { duracao: 2 })
  const destaque = new Set(
    reunioes[0]
      ? Array.from({ length: reunioes[0].horas }, (_, indice) =>
          chaveDaHora(reunioes[0].dia, reunioes[0].inicio + indice),
        )
      : [],
  )
  const faltam = membros.filter(
    (membro) => !mapa.preencheram.includes(membro.id),
  )

  return (
    <section className="disp disp-grupo" aria-labelledby="disp-grupo-titulo">
      <header className="disp-topo">
        <h3 id="disp-grupo-titulo">Disponibilidade do grupo</h3>
        <p className="comu-nota">
          {total
            ? `${total} de ${membros.length} preencheram${
                faltam.length
                  ? ` (falta: ${faltam.map((membro) => membro.nome).join(', ')})`
                  : ''
              }. Cada um preenche a sua no ícone 🗓️ ao lado dos recados.`
            : 'Ninguém preencheu ainda. Cada um preenche a sua no ícone 🗓️ ao lado dos recados.'}
        </p>
      </header>

      {total > 0 && (
        <div className="disp-grupo-corpo">
          <Grade
            rotulo="Mapa de calor da disponibilidade do grupo"
            celula={(dia, hora) => {
              const chave = chaveDaHora(dia, hora)
              const livres = mapa.porHora.get(chave) ?? []
              const nivel = livres.length / total

              return {
                classe: `calor${nivel > 0.55 ? ' forte' : ''}${
                  destaque.has(chave) ? ' melhor' : ''
                }`,
                estilo: { '--nivel': `${Math.round(nivel * 100)}%` },
                conteudo: livres.length || '',
                titulo: livres.length
                  ? `${DIAS[dia]} ${hora}h: ${livres.length} de ${total} livres (${livres.map(nomeDe).join(', ')})`
                  : `${DIAS[dia]} ${hora}h: ninguém livre`,
              }
            }}
          />
          <div className="disp-melhores">
            <MelhoresHorarios
              titulo="Para reunião (1 h)"
              lista={reunioes}
              total={total}
              nomeDe={nomeDe}
            />
            <MelhoresHorarios
              titulo="Para atividade em grupo (2 h ou mais)"
              lista={atividades}
              total={total}
              nomeDe={nomeDe}
            />
            <p className="disp-legenda comu-nota">
              <span className="disp-escala" aria-hidden="true" /> de ninguém a
              todos livres · <span className="disp-chave-melhor" /> melhor
              horário
            </p>
          </div>
        </div>
      )}
    </section>
  )
}

function MelhoresHorarios({ titulo, lista, total, nomeDe }) {
  return (
    <div className="disp-sugestoes">
      <h4>{titulo}</h4>
      {lista.length ? (
        <ol>
          {lista.map((item, indice) => (
            <li key={`${item.dia}-${item.inicio}`}>
              <strong>
                {indice === 0 && '★ '}
                {item.texto}
              </strong>
              <small>
                {item.pessoas.length === total
                  ? 'todos livres'
                  : `${item.pessoas.length} de ${total}: ${item.pessoas.map(nomeDe).join(', ')}`}
              </small>
            </li>
          ))}
        </ol>
      ) : (
        <p className="comu-nota">
          Nenhum horário com pelo menos metade do grupo livre.
        </p>
      )}
    </div>
  )
}

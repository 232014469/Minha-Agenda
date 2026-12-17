import { useState } from 'react'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import {
  MAXIMO_NA_FILA,
  NIVEIS,
  ajustarBloco,
  apagarNota,
  nivelDaNota,
  notaDoNivel,
  registrarNota,
} from './estudo'
import { alterarEstudo } from './estudoStore'
import {
  TIPOS_DO_BLOCO,
  formatarDia,
  nomeDoNivel,
  textoDoNivel,
} from './textos'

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

/**
 * O nível de domínio do tópico depois do estudo (ou da revisão): cinco
 * botões, do Iniciante ao Dominado. `valor` e `aoMudar` usam o valor
 * guardado (nível × 2); null é nenhum escolhido ainda.
 */
export function EscolherNivel({ valor, aoMudar, id, estudo = false }) {
  const atual = valor === null ? null : nivelDaNota(valor)

  return (
    <fieldset className="estudo-niveis" aria-describedby={`${id}-dica`}>
      <legend>
        {/* A primeira vez é o estudo; as outras, revisões */}
        {estudo
          ? 'Como ficou o seu domínio depois do estudo?'
          : 'Como ficou o seu domínio depois da revisão?'}
      </legend>
      <div className="estudo-niveis-opcoes">
        {NIVEIS.map((opcao) => (
          <label
            key={opcao.nivel}
            className={`estudo-nivel nivel-${opcao.nivel}`}
            title={`Volta para revisão em ${opcao.dias} ${opcao.dias === 1 ? 'dia' : 'dias'}`}
          >
            <input
              type="radio"
              name={id}
              value={opcao.nivel}
              checked={atual === opcao.nivel}
              onChange={() => aoMudar(notaDoNivel(opcao.nivel))}
            />
            <span className="estudo-nivel-numero">{opcao.nivel}</span>
            {opcao.nome}
          </label>
        ))}
      </div>
      <p id={`${id}-dica`} className="estudo-niveis-dica">
        {atual === null
          ? 'Quanto mais domínio, mais tempo até a próxima revisão.'
          : `Volta para revisão em ${NIVEIS[atual - 1].dias} ${NIVEIS[atual - 1].dias === 1 ? 'dia' : 'dias'}.`}
      </p>
    </fieldset>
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
  const fila = bloco.fila ?? []
  const rotulo = bloco.livre
    ? bloco.semTopico
      ? 'Sem tópico para estudar'
      : 'Livre'
    : 'Não registrado'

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
        {bloco.hora || 'Fora do horário'}
        {fila.length > 1 && ` · fila de ${fila.length}`}
        {bloco.manual && !bloco.feito && (
          <span className="estudo-bloco-manual" title="Mudado à mão">
            {' '}
            · à mão
          </span>
        )}
      </span>
      {!fila.length && <span className="estudo-bloco-topico">{rotulo}</span>}
      {fila.length === 1 && (
        <>
          <span className="estudo-bloco-topico">{fila[0].topico.nome}</span>
          <span className="estudo-bloco-materia">{fila[0].materia.nome}</span>
        </>
      )}
      {fila.length > 1 && (
        <ol className="estudo-bloco-fila">
          {fila.map((item) => (
            <li
              key={item.topico.id}
              className={`materia-cor-${item.materia.cor}${
                item.nota !== undefined ? ' com-nota' : ''
              }`}
            >
              <span className="estudo-marca" aria-hidden="true" />
              <span>{item.topico.nome}</span>
              {item.nota !== undefined && (
                <strong title={nomeDoNivel(item.nota)}>
                  {nivelDaNota(item.nota)}/5
                </strong>
              )}
            </li>
          ))}
        </ol>
      )}
      {fila.length === 1 &&
        (fila[0].nota !== undefined ? (
          <span className="estudo-bloco-nota">{nomeDoNivel(fila[0].nota)}</span>
        ) : (
          <span
            className={`estudo-bloco-tipo ${fila[0].tipo}`}
            title={fila[0].motivo?.longo}
          >
            {fila[0].motivo?.curto ?? TIPOS_DO_BLOCO[fila[0].tipo]}
          </span>
        ))}
      {fila.length > 1 && !bloco.feito && (
        <span
          className={`estudo-bloco-tipo ${bloco.tipo}`}
          title={bloco.motivo?.longo}
        >
          {bloco.motivo?.curto ?? TIPOS_DO_BLOCO[bloco.tipo]}
        </span>
      )}
    </button>
  )
}

/** Um tópico da fila na janela do bloco: o nível dele e os controles. */
function ItemDaFila({
  item,
  posicao,
  total,
  bloco,
  hoje,
  podeMudar,
  aoMover,
  aoTirar,
}) {
  const [nota, setNota] = useState(null)
  const podeRegistrar = bloco.dia <= hoje
  const id = `nota-${item.topico.id}`

  return (
    <li className={`estudo-fila-item materia-cor-${item.materia.cor}`}>
      <div className="estudo-fila-topo">
        <span className="estudo-fila-posicao">{posicao + 1}</span>
        <span className="estudo-fila-nome">
          <strong>{item.topico.nome}</strong>
          <small>
            {item.materia.nome}
            {item.topico.dominio !== null &&
              ` · nível ${textoDoNivel(item.topico.dominio)}`}
          </small>
          {item.motivo && (
            <small className="estudo-fila-motivo">
              Por que agora: {item.motivo.longo}
            </small>
          )}
        </span>
        {podeMudar && item.nota === undefined && (
          <span className="estudo-fila-controles">
            <button
              type="button"
              className="estudo-icone-botao"
              aria-label={`Subir ${item.topico.nome} na fila`}
              title="Subir"
              disabled={posicao === 0}
              onClick={() => aoMover(posicao, -1)}
            >
              ↑
            </button>
            <button
              type="button"
              className="estudo-icone-botao"
              aria-label={`Descer ${item.topico.nome} na fila`}
              title="Descer"
              disabled={posicao === total - 1}
              onClick={() => aoMover(posicao, 1)}
            >
              ↓
            </button>
            <button
              type="button"
              className="estudo-icone-botao"
              aria-label={`Tirar ${item.topico.nome} da fila`}
              title="Tirar da fila"
              onClick={() => aoTirar(posicao)}
            >
              ×
            </button>
          </span>
        )}
      </div>

      {podeRegistrar &&
        (item.nota !== undefined ? (
          <p className="estudo-fila-nota">
            Nível <strong>{nomeDoNivel(item.nota)}</strong>
            <button
              type="button"
              className="estudo-link"
              onClick={() =>
                alterarEstudo((atual) =>
                  apagarNota(atual, {
                    dia: bloco.dia,
                    hora: bloco.hora,
                    topico: item.topico.id,
                  }),
                )
              }
            >
              apagar
            </button>
          </p>
        ) : (
          <div className="estudo-fila-registrar">
            <EscolherNivel
              id={id}
              valor={nota}
              aoMudar={setNota}
              estudo={item.topico.status === 'novo'}
            />
            <button
              type="button"
              className="estudo-botao principal"
              disabled={nota === null}
              onClick={() =>
                alterarEstudo((atual) =>
                  registrarNota(atual, {
                    dia: bloco.dia,
                    hora: bloco.hora,
                    topico: item.topico.id,
                    nota,
                  }),
                )
              }
            >
              Registrar
            </button>
          </div>
        ))}
    </li>
  )
}

/**
 * Janela de um bloco: a fila do que estudar nele (o rodízio sugere um
 * tópico; dá para acrescentar outros, mudar a ordem e tirar), o nível de
 * domínio de cada tópico (de hoje ou de um dia que passou), deixar o horário livre ou
 * voltar ao rodízio automático. Cada tópico tem o seu nível e a sua revisão.
 */
export function JanelaDoBloco({ bloco, origem, estado, hoje, aoFechar }) {
  const fila = bloco.fila ?? []
  const ids = fila.map((item) => item.topico.id)
  const podeMudar = bloco.dia >= hoje && !bloco.avulso
  const passou = bloco.dia < hoje
  const [outro, setOutro] = useState('')
  const [notaDoOutro, setNotaDoOutro] = useState(null)
  // A fila é de uma matéria só: com tópicos nela, só se acrescenta dessa
  // matéria (outra matéria é outro bloco)
  const materiaDaFila = fila[0]?.materia
  const materiasParaEscolher = estado.materias
    .filter((materia) => !materiaDaFila || materia.id === materiaDaFila.id)
    .map((materia) => ({
      ...materia,
      topicos: materia.topicos.filter((topico) => !ids.includes(topico.id)),
    }))
    .filter((materia) => materia.topicos.length)

  const mudarFila = (novos) =>
    alterarEstudo((atual) => ajustarBloco(atual, bloco.chave, novos))

  function mover(posicao, passo) {
    const novos = [...ids]

    ;[novos[posicao], novos[posicao + passo]] = [
      novos[posicao + passo],
      novos[posicao],
    ]
    mudarFila(novos)
  }

  return (
    <JanelaNaPagina
      origem={origem}
      largura={460}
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
              {bloco.manual && !passou && ' · mudado à mão'}
            </p>
            <h2>
              {bloco.livre
                ? 'Horário livre'
                : fila.length
                  ? fila.length > 1
                    ? `Fila de ${fila.length} tópicos`
                    : 'O que estudar'
                  : 'Bloco não registrado'}
            </h2>
            {fila.length > 0 && !passou && (
              <p className="estudo-janela-materia">
                {bloco.dia === hoje
                  ? 'Ao terminar cada tópico, marque como ficou o seu domínio: cada um volta para revisão no seu tempo.'
                  : 'Monte a fila do bloco; o domínio de cada tópico você marca no dia.'}
              </p>
            )}
          </header>

          {fila.length > 0 && (
            <ol className="estudo-fila">
              {fila.map((item, posicao) => (
                <ItemDaFila
                  key={item.topico.id}
                  item={item}
                  posicao={posicao}
                  total={fila.length}
                  bloco={bloco}
                  hoje={hoje}
                  podeMudar={podeMudar}
                  aoMover={mover}
                  aoTirar={(indice) =>
                    mudarFila(ids.filter((_, outra) => outra !== indice))
                  }
                />
              ))}
            </ol>
          )}

          {podeMudar &&
            fila.length < MAXIMO_NA_FILA &&
            materiasParaEscolher.length > 0 && (
              <section className="estudo-janela-parte">
                {materiaDaFila && (
                  <p className="estudo-janela-materia">
                    A fila junta tópicos da mesma matéria. Para adiantar outra
                    matéria, use outro bloco.
                  </p>
                )}
                <EscolherTopico
                  id="bloco-acrescentar"
                  rotulo={
                    materiaDaFila
                      ? `Acrescentar um tópico de ${materiaDaFila.nome}`
                      : 'Estudar um tópico neste horário'
                  }
                  materias={materiasParaEscolher}
                  valor=""
                  aoMudar={(id) => id && mudarFila([...ids, id])}
                />
              </section>
            )}

          {passou && materiasParaEscolher.length > 0 && (
            <section className="estudo-janela-parte">
              <h3>
                {materiaDaFila
                  ? `Estudou mais algum tópico de ${materiaDaFila.nome} neste bloco?`
                  : 'O que você estudou?'}
              </h3>
              <EscolherTopico
                id="bloco-topico-estudado"
                rotulo="Tópico"
                materias={materiasParaEscolher}
                valor={outro}
                aoMudar={setOutro}
              />
              <EscolherNivel
                estudo={
                  Boolean(outro) &&
                  !estado.notas.some((nota) => nota[2] === outro)
                }
                id="bloco-nota-outro"
                valor={notaDoOutro}
                aoMudar={setNotaDoOutro}
              />
              <div className="estudo-acoes">
                <button
                  type="button"
                  className="estudo-botao principal"
                  disabled={!outro || notaDoOutro === null}
                  onClick={() => {
                    alterarEstudo((atual) =>
                      registrarNota(atual, {
                        dia: bloco.dia,
                        hora: bloco.hora,
                        topico: outro,
                        nota: notaDoOutro,
                      }),
                    )
                    setOutro('')
                    setNotaDoOutro(null)
                  }}
                >
                  Registrar
                </button>
              </div>
            </section>
          )}

          {podeMudar && (
            <div className="estudo-acoes">
              {!bloco.livre && (
                <button
                  type="button"
                  className="estudo-botao"
                  onClick={() => fechar(() => mudarFila('livre'))}
                >
                  Deixar livre
                </button>
              )}
              {bloco.manual && (
                <button
                  type="button"
                  className="estudo-botao"
                  onClick={() => mudarFila(null)}
                >
                  Voltar ao automático
                </button>
              )}
            </div>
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

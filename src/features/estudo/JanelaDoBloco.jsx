import { useState } from 'react'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import {
  NIVEIS,
  ajustarDia,
  apagarNota,
  apagarParte,
  nivelDaNota,
  notaDoNivel,
  registrarNota,
  registrarParte,
  topicosComSituacao,
} from './estudo'
import { alterarEstudo } from './estudoStore'
import { formatarDia, nomeDoNivel, textoDoNivel } from './textos'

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

const horario = (periodo) =>
  periodo.avulso ? 'Fora do horário' : `${periodo.inicio}–${periodo.fim}`

/** Como ficou um registro: o nível (concluído) ou "em estudo" (parte). */
function situacaoDoRegistro(registro) {
  return registro.tipo === 'parcial' ? 'em estudo' : nomeDoNivel(registro.nota)
}

/**
 * Cartão de um período do cronograma (no Início e no Cronograma): a
 * matéria do dia, o que já foi estudado e as sugestões de por onde seguir.
 */
export function CartaoDoBloco({ bloco: periodo, aoAbrir, comDia = false }) {
  const pendentes = periodo.sugestoes.filter(
    (sugestao) =>
      !periodo.registros.some((item) => item.topico.id === sugestao.topico.id),
  )

  return (
    <button
      type="button"
      className={`estudo-bloco${periodo.materia ? ` materia-cor-${periodo.materia.cor}` : ''}${
        periodo.feito ? ' feito' : ''
      }${periodo.livre ? ' livre' : ''}${periodo.perdido ? ' perdido' : ''}`}
      onClick={(evento) =>
        aoAbrir(periodo, evento.currentTarget.getBoundingClientRect())
      }
    >
      <span className="estudo-bloco-hora">
        {comDia && `${formatarDia(periodo.dia)} · `}
        {horario(periodo)}
        {periodo.manual && !periodo.livre && (
          <span className="estudo-bloco-manual" title="Escolhida por você">
            {' '}
            · à mão
          </span>
        )}
      </span>

      {periodo.livre && (
        <span className="estudo-bloco-topico">
          {periodo.semTopico ? 'Sem conteúdo para estudar' : 'Livre'}
        </span>
      )}
      {periodo.perdido && (
        <span className="estudo-bloco-topico">Não registrado</span>
      )}

      {periodo.materia && (
        <span className="estudo-bloco-topico">{periodo.materia.nome}</span>
      )}

      {periodo.registros.length > 0 && (
        <ul className="estudo-bloco-fila">
          {periodo.registros.map((registro) => (
            <li
              key={`${registro.topico.id}${registro.tipo}`}
              className={`com-nota materia-cor-${registro.materia.cor}${
                registro.tipo === 'parcial' ? ' parcial' : ''
              }`}
            >
              <span className="estudo-marca" aria-hidden="true" />
              <span>{registro.topico.nome}</span>
              <strong>{situacaoDoRegistro(registro)}</strong>
            </li>
          ))}
        </ul>
      )}

      {periodo.materia &&
        !periodo.avulso &&
        !periodo.perdido &&
        !pendentes.length &&
        !periodo.registros.length && (
          <span className="estudo-bloco-livre">
            Sem sugestão nova: revise a matéria à vontade
          </span>
        )}

      {pendentes.length > 0 && (
        <ul className="estudo-bloco-sugestoes">
          {pendentes.map((sugestao) => (
            <li key={sugestao.topico.id} title={sugestao.motivo.longo}>
              <span>{sugestao.topico.nome}</span>
              <small className={`estudo-bloco-tipo ${sugestao.tipo}`}>
                {sugestao.motivo.curto}
              </small>
            </li>
          ))}
        </ul>
      )}
    </button>
  )
}

/**
 * Um tópico na janela do período: por que ele está ali e, no dia (ou
 * depois), "Terminei" (com o nível de domínio) ou "Estudei uma parte" (fica
 * em estudo, sem nível). Revisão só se conclui: ela vem depois do estudo.
 */
function TopicoParaEstudar({ topico, motivo, periodo, podeRegistrar }) {
  const [concluindo, setConcluindo] = useState(false)
  const [nota, setNota] = useState(null)
  const primeiraVez = topico.notas.length === 0
  const onde = { dia: periodo.dia, hora: periodo.hora, topico: topico.id }
  const id = `nivel-${topico.id}`

  return (
    <li className={`estudo-fila-item materia-cor-${topico.materia.cor}`}>
      <span className="estudo-fila-nome">
        <strong>{topico.nome}</strong>
        <small>
          {topico.status === 'emEstudo'
            ? 'Em estudo'
            : topico.dominio !== null
              ? `Nível ${textoDoNivel(topico.dominio)}`
              : 'Ainda não estudado'}
        </small>
        {motivo && (
          <small className="estudo-fila-motivo">Por que: {motivo.longo}</small>
        )}
      </span>

      {podeRegistrar && !concluindo && (
        <div className="estudo-acoes">
          <button
            type="button"
            className="estudo-botao principal"
            onClick={() => setConcluindo(true)}
          >
            {primeiraVez ? 'Terminei' : 'Revisei'}
          </button>
          {primeiraVez && (
            <button
              type="button"
              className="estudo-botao"
              onClick={() =>
                alterarEstudo((atual) => registrarParte(atual, onde))
              }
            >
              Estudei uma parte
            </button>
          )}
        </div>
      )}

      {concluindo && (
        <div className="estudo-fila-registrar">
          <EscolherNivel
            id={id}
            valor={nota}
            aoMudar={setNota}
            estudo={primeiraVez}
          />
          <div className="estudo-acoes">
            <button
              type="button"
              className="estudo-botao principal"
              disabled={nota === null}
              onClick={() =>
                alterarEstudo((atual) =>
                  registrarNota(atual, { ...onde, nota }),
                )
              }
            >
              Registrar
            </button>
            <button
              type="button"
              className="estudo-botao"
              onClick={() => setConcluindo(false)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </li>
  )
}

/**
 * Janela de um período: a matéria do dia e por que ela, as sugestões de por
 * onde seguir, o que você estudou (concluído com nível, ou uma parte, em
 * estudo), registrar outro tópico e mudar a matéria do dia (vale para o dia
 * todo), deixar o dia livre ou voltar ao rodízio.
 */
export function JanelaDoBloco({
  bloco: periodo,
  origem,
  estado,
  hoje,
  aoFechar,
}) {
  const [outro, setOutro] = useState('')
  const podeRegistrar = periodo.dia <= hoje
  const podeMudar = periodo.dia >= hoje && !periodo.avulso
  const topicos = topicosComSituacao(estado, hoje)
  const porId = new Map(topicos.map((topico) => [topico.id, topico]))
  const registrados = new Set(
    periodo.registros.map((registro) => registro.topico.id),
  )
  const pendentes = periodo.sugestoes.filter(
    (sugestao) => !registrados.has(sugestao.topico.id),
  )
  const sugeridos = new Set(pendentes.map((sugestao) => sugestao.topico.id))
  // Outro tópico: da matéria do dia (sem matéria, qualquer uma)
  const materiasParaEscolher = estado.materias
    .filter((materia) => !periodo.materia || materia.id === periodo.materia.id)
    .map((materia) => ({
      ...materia,
      topicos: materia.topicos.filter(
        (topico) => !registrados.has(topico.id) && !sugeridos.has(topico.id),
      ),
    }))
    .filter((materia) => materia.topicos.length)
  const mudarDia = (valor) =>
    alterarEstudo((atual) => ajustarDia(atual, periodo.dia, valor))

  return (
    <JanelaNaPagina
      origem={origem}
      largura={460}
      rotulo="Período de estudo"
      className="estudo-janela"
      aoFechar={aoFechar}
    >
      {(fechar) => (
        <div className="estudo-janela-corpo">
          <header>
            <p className="estudo-janela-quando">
              {formatarDia(periodo.dia)} · {horario(periodo)}
            </p>
            <h2>
              <MarcaDaMateria materia={periodo.materia} />
              {periodo.materia
                ? periodo.materia.nome
                : periodo.livre
                  ? 'Dia livre'
                  : 'Período não registrado'}
            </h2>
            {periodo.motivo && (
              <p className="estudo-janela-materia">
                Por que esta matéria: {periodo.motivo.longo}
              </p>
            )}
          </header>

          {pendentes.length > 0 && (
            <section className="estudo-janela-parte">
              <h3>
                {podeRegistrar ? 'Por onde seguir' : 'O que estudar, na ordem'}
              </h3>
              <ol className="estudo-fila">
                {pendentes.map((sugestao) => (
                  <TopicoParaEstudar
                    key={sugestao.topico.id}
                    topico={porId.get(sugestao.topico.id)}
                    motivo={sugestao.motivo}
                    periodo={periodo}
                    podeRegistrar={podeRegistrar}
                  />
                ))}
              </ol>
            </section>
          )}

          {periodo.registros.length > 0 && (
            <section className="estudo-janela-parte">
              <h3>O que você estudou</h3>
              <ul className="estudo-registros">
                {periodo.registros.map((registro) => (
                  <li key={`${registro.topico.id}${registro.tipo}`}>
                    <MarcaDaMateria materia={registro.materia} />
                    <span>
                      {registro.topico.nome}
                      <small>
                        {registro.tipo === 'parcial'
                          ? 'Uma parte · continua em estudo'
                          : `Concluído · ${nomeDoNivel(registro.nota)}`}
                      </small>
                    </span>
                    <button
                      type="button"
                      className="estudo-link"
                      onClick={() =>
                        alterarEstudo((atual) =>
                          (registro.tipo === 'parcial'
                            ? apagarParte
                            : apagarNota)(atual, {
                            dia: periodo.dia,
                            hora: registro.hora,
                            topico: registro.topico.id,
                          }),
                        )
                      }
                    >
                      apagar
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {podeRegistrar &&
            !periodo.livre &&
            materiasParaEscolher.length > 0 && (
              <section className="estudo-janela-parte">
                <EscolherTopico
                  id="periodo-outro"
                  rotulo={
                    periodo.materia
                      ? `Estudou outro tópico de ${periodo.materia.nome}?`
                      : 'O que você estudou?'
                  }
                  materias={materiasParaEscolher}
                  valor={outro}
                  aoMudar={setOutro}
                />
                {outro && porId.get(outro) && (
                  <ol className="estudo-fila">
                    <TopicoParaEstudar
                      key={outro}
                      topico={porId.get(outro)}
                      periodo={periodo}
                      podeRegistrar
                    />
                  </ol>
                )}
              </section>
            )}

          {podeMudar && (
            <section className="estudo-janela-parte">
              <label className="campo" htmlFor="periodo-materia">
                Matéria deste dia (vale para todos os períodos dele)
                <select
                  id="periodo-materia"
                  value={periodo.materia?.id ?? ''}
                  onChange={(evento) => mudarDia(evento.target.value || null)}
                >
                  {!periodo.materia && <option value="">Escolha…</option>}
                  {estado.materias.map((materia) => (
                    <option key={materia.id} value={materia.id}>
                      {materia.nome}
                    </option>
                  ))}
                </select>
              </label>
              <div className="estudo-acoes">
                {!periodo.livre && (
                  <button
                    type="button"
                    className="estudo-botao"
                    onClick={() => fechar(() => mudarDia('livre'))}
                  >
                    Deixar o dia livre
                  </button>
                )}
                {periodo.manual && (
                  <button
                    type="button"
                    className="estudo-botao"
                    onClick={() => mudarDia(null)}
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

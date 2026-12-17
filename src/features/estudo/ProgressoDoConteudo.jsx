import { useState } from 'react'
import { DOMINADO, NIVEIS, porcento } from './estudo'
import { MarcaDaMateria } from './JanelaDoBloco'
import { nomeDoNivel, virgula } from './textos'

/**
 * Uma barra dividida em partes (do mais forte ao vazio), com a legenda de
 * cada parte: nome, quantos e a porcentagem.
 */
function BarraEmPartes({ partes, rotulo }) {
  const total = partes.reduce((soma, parte) => soma + parte.valor, 0)

  return (
    <div className="estudo-partes">
      <div className="estudo-partes-barra" role="img" aria-label={rotulo}>
        {partes
          .filter((parte) => parte.valor > 0)
          .map((parte) => (
            <span
              key={parte.nome}
              className={parte.classe}
              style={{ flexGrow: parte.valor }}
              title={`${parte.nome}: ${parte.valor} (${porcento(parte.valor, total)}%)`}
            />
          ))}
      </div>
      <ul className="estudo-partes-legenda">
        {partes.map((parte) => (
          <li key={parte.nome}>
            <span className={`estudo-partes-cor ${parte.classe}`} />
            {parte.nome}
            <strong>{parte.valor}</strong>
            <small>{porcento(parte.valor, total)}%</small>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** O número grande do painel: a porcentagem e o que ela quer dizer. */
function Destaque({ valor, texto, detalhe }) {
  return (
    <p className="estudo-destaque">
      <strong>{valor}%</strong>
      <span>
        {texto}
        <small>{detalhe}</small>
      </span>
    </p>
  )
}

const partesDoConteudo = (andamento) => [
  { nome: 'Dominado', valor: andamento.dominados, classe: 'forte' },
  { nome: 'Em revisão', valor: andamento.revisao, classe: 'medio' },
  { nome: 'Em estudo', valor: andamento.emEstudo, classe: 'leve' },
  { nome: 'A estudar', valor: andamento.novos, classe: 'vazio' },
]

const partesDaRevisao = (andamento) => [
  { nome: 'Revisado', valor: andamento.revisados, classe: 'forte' },
  { nome: 'Estudado uma vez', valor: andamento.soUmaVez, classe: 'medio' },
]

function PainelGeral({ andamento }) {
  return (
    <>
      <Destaque
        valor={porcento(andamento.estudados, andamento.total)}
        texto="do conteúdo já estudado"
        detalhe={`${andamento.estudados} de ${andamento.total} tópicos`}
      />
      <BarraEmPartes
        rotulo="Todo o conteúdo: dominado, em revisão, em estudo e a estudar"
        partes={partesDoConteudo(andamento)}
      />
      {andamento.estudados > 0 && (
        <div className="estudo-por-nivel">
          <p className="estudo-rotulo">Tópicos estudados por nível</p>
          <ol>
            {NIVEIS.map((opcao, indice) => (
              <li key={opcao.nivel}>
                <span className={`estudo-nivel-numero nivel-${opcao.nivel}`}>
                  {opcao.nivel}
                </span>
                {opcao.nome}
                <strong>{andamento.porNivel[indice]}</strong>
              </li>
            ))}
          </ol>
        </div>
      )}
    </>
  )
}

function PainelRevisado({ andamento }) {
  if (!andamento.estudados) {
    return (
      <p className="estudo-dia-vazio">
        Aparece depois que você estudar os primeiros tópicos.
      </p>
    )
  }

  return (
    <>
      <Destaque
        valor={porcento(andamento.revisados, andamento.estudados)}
        texto="do que você estudou já foi revisado"
        detalhe={`${andamento.revisados} de ${andamento.estudados} tópicos estudados`}
      />
      <BarraEmPartes
        rotulo="Do conteúdo estudado: revisado e estudado uma vez"
        partes={partesDaRevisao(andamento)}
      />
      <p className="estudo-partes-nota">
        {andamento.vencidos
          ? `${andamento.vencidos} ${andamento.vencidos === 1 ? 'revisão vencida entra' : 'revisões vencidas entram'} primeiro no cronograma.`
          : 'Nenhuma revisão vencida.'}
      </p>
    </>
  )
}

const SITUACAO = {
  novo: 'A estudar',
  emEstudo: 'Em estudo',
  revisao: 'Em revisão',
  dominado: 'Dominado',
}

function PainelDaMateria({ item }) {
  const { andamento, topicos } = item

  return (
    <>
      <div className="estudo-numeros compacto estudo-numeros-materia">
        <div className="estudo-numero">
          <span className="estudo-numero-rotulo">Estudado</span>
          <strong>{porcento(andamento.estudados, andamento.total)}%</strong>
          <span className="estudo-numero-detalhe">
            {andamento.estudados} de {andamento.total} tópicos
          </span>
        </div>
        <div className="estudo-numero">
          <span className="estudo-numero-rotulo">Revisado</span>
          <strong>
            {andamento.estudados
              ? `${porcento(andamento.revisados, andamento.estudados)}%`
              : '—'}
          </strong>
          <span className="estudo-numero-detalhe">do estudado</span>
        </div>
        <div className="estudo-numero">
          <span className="estudo-numero-rotulo">Nível médio</span>
          <strong>{virgula(andamento.nivel)}</strong>
          <span className="estudo-numero-detalhe">de 1 a 5</span>
        </div>
      </div>
      <BarraEmPartes
        rotulo={`${item.materia.nome}: dominado, em revisão, em estudo e a estudar`}
        partes={partesDoConteudo(andamento)}
      />
      <ul className="estudo-lista estudo-topicos-da-materia">
        {topicos.map((topico) => (
          <li key={topico.id}>
            <span
              className={`estudo-situacao ${topico.status}`}
              title={SITUACAO[topico.status]}
            />
            <span>
              {topico.nome}
              <small>
                {SITUACAO[topico.status]}
                {topico.notas.length >= 2 && ' · revisado'}
                {topico.vencida && ' · revisão vencida'}
              </small>
            </span>
            <strong
              className={
                topico.dominio !== null && topico.dominio < DOMINADO
                  ? 'abaixo'
                  : undefined
              }
            >
              {topico.status === 'emEstudo'
                ? 'em estudo'
                : topico.dominio === null
                  ? '—'
                  : nomeDoNivel(topico.dominio)}
            </strong>
          </li>
        ))}
      </ul>
    </>
  )
}

/**
 * Progresso do conteúdo, em abas: "Geral" (quanto de todo o conteúdo já foi
 * estudado), "Revisado" (do que foi estudado, quanto já teve revisão) e,
 * depois, uma aba para cada matéria.
 */
export default function ProgressoDoConteudo({ conteudo, porMateria }) {
  const [aba, setAba] = useState('geral')
  const daMateria = porMateria.find((item) => item.materia.id === aba)
  const atual = daMateria ? aba : aba === 'revisado' ? 'revisado' : 'geral'

  return (
    <section className="secao-caixa" aria-labelledby="progresso-conteudo">
      <header>
        <h2 id="progresso-conteudo">Progresso do conteúdo</h2>
        <p>Quanto do conteúdo você já estudou e revisou.</p>
      </header>

      <div className="abas" role="group" aria-label="Ver o progresso de">
        <button
          type="button"
          aria-pressed={atual === 'geral'}
          onClick={() => setAba('geral')}
        >
          Geral
        </button>
        <button
          type="button"
          aria-pressed={atual === 'revisado'}
          onClick={() => setAba('revisado')}
        >
          Revisado
        </button>
        {porMateria.map((item) => (
          <button
            key={item.materia.id}
            type="button"
            aria-pressed={atual === item.materia.id}
            onClick={() => setAba(item.materia.id)}
          >
            <MarcaDaMateria materia={item.materia} />
            {item.materia.nome}
          </button>
        ))}
      </div>

      <div className="estudo-progresso-painel">
        {atual === 'geral' && <PainelGeral andamento={conteudo} />}
        {atual === 'revisado' && <PainelRevisado andamento={conteudo} />}
        {daMateria && <PainelDaMateria item={daMateria} />}
      </div>
    </section>
  )
}

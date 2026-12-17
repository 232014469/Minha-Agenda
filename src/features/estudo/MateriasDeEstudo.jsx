import { useState } from 'react'
import SeletorCor from '../../shared/components/SeletorCor'
import '../../shared/cores.css'
import '../../shared/secao.css'
import {
  PESOS,
  TIPOS_DE_OBJETIVO,
  apagarMateria,
  apagarTopico,
  novoId,
  topicosDoTexto,
} from './estudo'
import { alterarEstudo, useEstudo } from './estudoStore'
import './Estudo.css'

/** O objetivo: nome, tipo, data da prova e o que importa de cada tipo. */
export function FormularioDoObjetivo({ objetivo, aoSalvar, textoDoBotao }) {
  const [rascunho, setRascunho] = useState(objetivo)
  const mudar = (nome) => (evento) =>
    setRascunho((atual) => ({ ...atual, [nome]: evento.target.value }))

  return (
    <form
      className="estudo-form"
      onSubmit={(evento) => {
        evento.preventDefault()
        aoSalvar(rascunho)
      }}
    >
      <fieldset className="estudo-escolhas">
        <legend>Estudo para</legend>
        {TIPOS_DE_OBJETIVO.map((tipo) => (
          <label key={tipo.id} className="estudo-escolha">
            <input
              type="radio"
              name="objetivo-tipo"
              value={tipo.id}
              checked={rascunho.tipo === tipo.id}
              onChange={mudar('tipo')}
            />
            {tipo.nome}
          </label>
        ))}
      </fieldset>
      <label className="campo" htmlFor="objetivo-nome">
        Objetivo
        <input
          id="objetivo-nome"
          value={rascunho.nome}
          maxLength={120}
          placeholder={
            rascunho.tipo === 'concurso'
              ? 'Ex.: Técnico Judiciário — TRT'
              : rascunho.tipo === 'escola'
                ? 'Ex.: Provas do 2º bimestre'
                : 'Ex.: Enem 2027'
          }
          onChange={mudar('nome')}
        />
      </label>
      <div className="estudo-form-linha">
        <label className="campo" htmlFor="objetivo-data">
          Data da prova (opcional)
          <input
            id="objetivo-data"
            type="date"
            value={rascunho.data}
            onChange={mudar('data')}
          />
        </label>
        {rascunho.tipo === 'concurso' && (
          <label className="campo" htmlFor="objetivo-banca">
            Banca
            <input
              id="objetivo-banca"
              value={rascunho.banca}
              maxLength={120}
              placeholder="Ex.: FCC"
              onChange={mudar('banca')}
            />
          </label>
        )}
        {rascunho.tipo === 'concurso' && (
          <label className="campo" htmlFor="objetivo-cargo">
            Cargo
            <input
              id="objetivo-cargo"
              value={rascunho.cargo}
              maxLength={120}
              onChange={mudar('cargo')}
            />
          </label>
        )}
        {rascunho.tipo === 'escola' && (
          <label className="campo" htmlFor="objetivo-serie">
            Série / ano
            <input
              id="objetivo-serie"
              value={rascunho.serie}
              maxLength={120}
              placeholder="Ex.: 2º ano do ensino médio"
              onChange={mudar('serie')}
            />
          </label>
        )}
      </div>
      <button type="submit" className="estudo-botao principal">
        {textoDoBotao}
      </button>
    </form>
  )
}

function EscolherPeso({ nome, valor, aoMudar }) {
  return (
    <fieldset className="estudo-escolhas">
      <legend>Importância no edital</legend>
      {PESOS.map((peso) => (
        <label key={peso.id} className="estudo-escolha">
          <input
            type="radio"
            name={nome}
            value={peso.id}
            checked={valor === peso.id}
            onChange={() => aoMudar(peso.id)}
          />
          {peso.nome}
        </label>
      ))}
    </fieldset>
  )
}

/** Uma matéria cadastrada: nome, cor, importância e os tópicos dela. */
function MateriaDeEstudo({ materia }) {
  const [aberta, setAberta] = useState(false)
  const [colados, setColados] = useState('')
  const [apagando, setApagando] = useState(false)

  function mudarMateria(mudanca) {
    alterarEstudo((atual) => ({
      ...atual,
      materias: atual.materias.map((item) =>
        item.id === materia.id ? { ...item, ...mudanca } : item,
      ),
    }))
  }

  function acrescentarTopicos() {
    const existentes = new Set(
      materia.topicos.map((topico) => topico.nome.toLocaleLowerCase('pt-BR')),
    )
    const novos = topicosDoTexto(colados)
      .filter((nome) => !existentes.has(nome.toLocaleLowerCase('pt-BR')))
      .map((nome) => ({ id: novoId(), nome }))

    mudarMateria({ topicos: [...materia.topicos, ...novos] })
    setColados('')
  }

  return (
    <li className={`estudo-materia materia-cor-${materia.cor}`}>
      <button
        type="button"
        className="estudo-materia-topo"
        aria-expanded={aberta}
        onClick={() => setAberta((atual) => !atual)}
      >
        <span className="estudo-marca" aria-hidden="true" />
        <strong>{materia.nome}</strong>
        <span className="estudo-materia-info">
          {materia.topicos.length}{' '}
          {materia.topicos.length === 1 ? 'tópico' : 'tópicos'} ·{' '}
          {PESOS.find((peso) => peso.id === materia.peso)?.nome}
        </span>
        <span aria-hidden="true">{aberta ? '▴' : '▾'}</span>
      </button>

      {aberta && (
        <div className="estudo-materia-corpo">
          <label className="campo" htmlFor={`materia-nome-${materia.id}`}>
            Nome
            <input
              id={`materia-nome-${materia.id}`}
              defaultValue={materia.nome}
              maxLength={120}
              onBlur={(evento) => {
                const nome = evento.target.value.trim()

                if (nome && nome !== materia.nome) mudarMateria({ nome })
                else evento.target.value = materia.nome
              }}
            />
          </label>
          <EscolherPeso
            nome={`peso-${materia.id}`}
            valor={materia.peso}
            aoMudar={(peso) => mudarMateria({ peso })}
          />
          <SeletorCor
            legenda="Cor"
            nome={`cor-${materia.id}`}
            valor={materia.cor}
            aoMudar={(cor) => mudarMateria({ cor })}
          />

          <div>
            <p className="estudo-rotulo">Tópicos</p>
            {materia.topicos.length ? (
              <ol className="estudo-lista-topicos">
                {materia.topicos.map((topico) => (
                  <li key={topico.id}>
                    <input
                      aria-label="Nome do tópico"
                      defaultValue={topico.nome}
                      maxLength={120}
                      onBlur={(evento) => {
                        const nome = evento.target.value.trim()

                        if (!nome) {
                          evento.target.value = topico.nome
                          return
                        }
                        if (nome !== topico.nome) {
                          mudarMateria({
                            topicos: materia.topicos.map((item) =>
                              item.id === topico.id ? { ...item, nome } : item,
                            ),
                          })
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="estudo-icone-botao"
                      aria-label={`Tirar o tópico ${topico.nome}`}
                      title="Tirar o tópico (e as notas dele)"
                      onClick={() =>
                        alterarEstudo((atual) => apagarTopico(atual, topico.id))
                      }
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="estudo-dia-vazio">Nenhum tópico ainda.</p>
            )}
          </div>

          <label className="campo" htmlFor={`colar-${materia.id}`}>
            Acrescentar tópicos (um por linha; pode colar do edital)
            <textarea
              id={`colar-${materia.id}`}
              rows={4}
              value={colados}
              onChange={(evento) => setColados(evento.target.value)}
            />
          </label>
          <div className="estudo-acoes">
            <button
              type="button"
              className="estudo-botao principal"
              disabled={!topicosDoTexto(colados).length}
              onClick={acrescentarTopicos}
            >
              Acrescentar
            </button>
            {apagando ? (
              <>
                <button
                  type="button"
                  className="estudo-botao perigo"
                  onClick={() =>
                    alterarEstudo((atual) => apagarMateria(atual, materia.id))
                  }
                >
                  Apagar de vez (com as notas)
                </button>
                <button
                  type="button"
                  className="estudo-botao"
                  onClick={() => setApagando(false)}
                >
                  Manter
                </button>
              </>
            ) : (
              <button
                type="button"
                className="estudo-botao"
                onClick={() => setApagando(true)}
              >
                Apagar matéria
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  )
}

/** Cadastro de uma matéria nova, já com os tópicos. */
function NovaMateriaDeEstudo() {
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState('azul')
  const [peso, setPeso] = useState(1)
  const [texto, setTexto] = useState('')
  const topicos = topicosDoTexto(texto)

  return (
    <form
      className="secao-caixa estudo-form"
      aria-labelledby="nova-materia-estudo"
      onSubmit={(evento) => {
        evento.preventDefault()
        if (!nome.trim()) return
        alterarEstudo((atual) => ({
          ...atual,
          materias: [
            ...atual.materias,
            {
              id: novoId(),
              nome: nome.trim(),
              cor,
              peso,
              topicos: topicos.map((item) => ({ id: novoId(), nome: item })),
            },
          ],
        }))
        setNome('')
        setTexto('')
        setPeso(1)
      }}
    >
      <header>
        <h2 id="nova-materia-estudo">Nova matéria</h2>
        <p>
          Matérias mais importantes no edital aparecem mais vezes no cronograma.
        </p>
      </header>
      <label className="campo" htmlFor="estudo-nova-nome">
        Nome da matéria
        <input
          id="estudo-nova-nome"
          value={nome}
          maxLength={120}
          placeholder="Ex.: Língua Portuguesa"
          onChange={(evento) => setNome(evento.target.value)}
        />
      </label>
      <EscolherPeso nome="peso-nova" valor={peso} aoMudar={setPeso} />
      <SeletorCor legenda="Cor" nome="cor-nova" valor={cor} aoMudar={setCor} />
      <label className="campo" htmlFor="estudo-nova-topicos">
        Tópicos (um por linha; pode colar o conteúdo do edital)
        <textarea
          id="estudo-nova-topicos"
          rows={6}
          value={texto}
          placeholder={'1. Compreensão de textos\n2. Ortografia\n3. Crase'}
          onChange={(evento) => setTexto(evento.target.value)}
        />
      </label>
      <p className="estudo-janela-materia">
        {topicos.length
          ? `${topicos.length} ${topicos.length === 1 ? 'tópico reconhecido' : 'tópicos reconhecidos'}`
          : 'Os tópicos também podem ser acrescentados depois.'}
      </p>
      <button
        type="submit"
        className="estudo-botao principal"
        disabled={!nome.trim()}
      >
        Adicionar matéria
      </button>
    </form>
  )
}

/** Matérias do modo estudo: o objetivo, as matérias e seus tópicos. */
export default function MateriasDeEstudo() {
  const estado = useEstudo()
  const [salvo, setSalvo] = useState(false)

  return (
    <div className="estudo-pagina">
      <h1 className="titulo-pagina">Matérias</h1>
      <p className="subtitulo-pagina">
        O que você vai estudar: cada matéria com os tópicos do edital ou da
        ementa. Depois de cada estudo ou revisão você marca o seu nível de
        domínio, e é ele que decide quando o tópico volta.
      </p>

      <div className="estudo-materias-grade">
        <div className="estudo-coluna-larga">
          <section className="secao-caixa" aria-labelledby="estudo-objetivo">
            <header>
              <h2 id="estudo-objetivo">Objetivo</h2>
              {salvo && <p role="status">Objetivo salvo.</p>}
            </header>
            <FormularioDoObjetivo
              key={JSON.stringify(estado.objetivo)}
              objetivo={estado.objetivo}
              textoDoBotao="Salvar objetivo"
              aoSalvar={(objetivo) => {
                alterarEstudo((atual) => ({ ...atual, objetivo }))
                setSalvo(true)
              }}
            />
          </section>

          <section className="secao-caixa" aria-labelledby="estudo-materias">
            <header>
              <h2 id="estudo-materias">Minhas matérias</h2>
              <p>
                Clique numa matéria para mudar os tópicos, a cor ou a
                importância.
              </p>
            </header>
            {estado.materias.length ? (
              <ul className="estudo-materias">
                {estado.materias.map((materia) => (
                  <MateriaDeEstudo key={materia.id} materia={materia} />
                ))}
              </ul>
            ) : (
              <p className="estudo-dia-vazio">
                Nenhuma matéria ainda. Comece pela ao lado.
              </p>
            )}
          </section>
        </div>

        <NovaMateriaDeEstudo />
      </div>
    </div>
  )
}

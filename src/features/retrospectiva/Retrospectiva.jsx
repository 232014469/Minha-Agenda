import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { nomeDoSemestre } from '../../dados/armazenamento'
import { usePreferencias } from '../../shared/preferencias'
import Sprite from '../../shared/gatinhos/Sprite'
import { ehGato } from '../../shared/gatinhos/gatos'
import {
  calcularRetrospectiva,
  diaEMes,
  tarefasDoMes,
} from './resumoDoSemestre'
import { baixar, compartilharStory, imagemDoStory } from './storyImagem'
import { ICONES, PALETA } from './visual'
import './Retrospectiva.css'

/** Quanto tempo cada story fica na tela antes de passar sozinho. */
const DURACAO_MS = 6500

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

/** Um ícone de traço da retrospectiva (ver visual.js). */
export function Icone({ nome, className = '' }) {
  return (
    <svg
      className={`retro-svg ${className}`.trim()}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {ICONES[nome].map((caminho) => (
        <path key={caminho} d={caminho} />
      ))}
    </svg>
  )
}

/**
 * Um cartão numerado, como uma etapa de uma jornada: ícone redondo no
 * canto, número, título espaçado, o conteúdo, uma linha com pontinho e a
 * fitinha na lateral, tudo na cor de destaque do story.
 */
function Cartao({ numero, rotulo, icone, children }) {
  return (
    <article className="retro-cartao">
      <span className="retro-cartao-icone">
        <Icone nome={icone} />
      </span>
      <span className="retro-cartao-numero">{numero}</span>
      <h2 className="retro-cartao-rotulo">{rotulo}</h2>
      <div className="retro-cartao-corpo">{children}</div>
      <span className="retro-cartao-linha" aria-hidden="true" />
      <span className="retro-cartao-fita" aria-hidden="true" />
    </article>
  )
}

/** Os stories do semestre (ou do mês), só com o que tem dado para mostrar. */
function montarStories(dados, recorte) {
  const doMes = recorte.tipo === 'mes'
  const palavra = doMes ? 'mês' : 'semestre'
  const etapas = []

  if (dados.total) {
    etapas.push({
      chave: 'entregas',
      acento: PALETA.dourado,
      icone: 'feito',
      rotulo: 'Entregas',
      corpo: (
        <>
          <p className="retro-numero">
            {dados.concluidas}
            <small> de {dados.total}</small>
          </p>
          <p className="retro-texto">
            {dados.concluidas === 1
              ? 'entrega concluída'
              : 'entregas concluídas'}{' '}
            no {palavra}.
            {dados.provas > 0 &&
              ` Entre elas, ${plural(dados.provas, 'prova', 'provas')}.`}
          </p>
          <div
            className="retro-barra"
            role="img"
            aria-label={`${Math.round((dados.concluidas / dados.total) * 100)}% concluído`}
          >
            <span
              style={{ width: `${(dados.concluidas / dados.total) * 100}%` }}
            />
          </div>
        </>
      ),
    })
  }

  if (dados.pontualidade !== null) {
    etapas.push({
      chave: 'pontualidade',
      acento: PALETA.salvia,
      icone: 'relogio',
      rotulo: 'No prazo',
      corpo: (
        <>
          <p className="retro-numero">{dados.pontualidade}%</p>
          <p className="retro-texto">
            das entregas saíram dentro do prazo.{' '}
            {dados.naUltimaHora > 0
              ? `${plural(dados.naUltimaHora, 'delas foi', 'delas foram')} nas últimas 24 horas.`
              : 'Sem correria na véspera.'}
          </p>
        </>
      ),
    })
  }

  if (dados.campea) {
    etapas.push({
      chave: 'materia',
      acento: PALETA.petroleo,
      icone: 'livro',
      rotulo: `Matéria do ${palavra}`,
      corpo: (
        <>
          <p className="retro-titulo-medio">{dados.campea.materia.nome}</p>
          <p className="retro-texto">
            {plural(
              dados.campea.feitas,
              'entrega concluída',
              'entregas concluídas',
            )}{' '}
            de {dados.campea.total}. A protagonista do {palavra}.
          </p>
        </>
      ),
    })
  }

  if (dados.semanaPuxada) {
    etapas.push({
      chave: 'semana',
      acento: PALETA.terracota,
      icone: 'calendario',
      rotulo: 'Semana mais puxada',
      corpo: (
        <>
          <p className="retro-titulo-medio">
            {diaEMes(dados.semanaPuxada.inicio)}
          </p>
          <p className="retro-texto">
            {plural(dados.semanaPuxada.quantas, 'entrega', 'entregas')} em sete
            dias.
            {dados.diaCorrido &&
              ` O dia mais cheio de prazos foi ${dados.diaCorrido.nome}.`}
          </p>
        </>
      ),
    })
  }

  if (dados.materias && dados.horasDeFalta !== null) {
    etapas.push({
      chave: 'faltas',
      acento: PALETA.marinho,
      icone: 'presenca',
      rotulo: 'Presença',
      corpo: (
        <>
          <p className="retro-numero">
            {dados.horasDeFalta}
            <small> h de falta</small>
          </p>
          <p className="retro-texto">
            {dados.horasDeFalta === 0
              ? 'Presença perfeita em todas as matérias.'
              : `${plural(dados.semFaltas, 'matéria ficou', 'matérias ficaram')} sem nenhuma falta.${
                  dados.maisFaltas
                    ? ` A que mais pesou: ${dados.maisFaltas.materia.nome}.`
                    : ''
                }`}
          </p>
        </>
      ),
    })
  }

  if (dados.mediaGeral !== null) {
    etapas.push({
      chave: 'notas',
      acento: PALETA.rosa,
      icone: 'estrela',
      rotulo: 'Notas',
      corpo: (
        <>
          <p className="retro-numero">
            {String(dados.mediaGeral).replace('.', ',')}
            <small> de média</small>
          </p>
          {dados.melhorNota && (
            <p className="retro-texto">
              Destaque para {dados.melhorNota.materia.nome}
              {dados.melhorNota.mencao
                ? `, com ${dados.melhorNota.mencao}`
                : ''}
              .
            </p>
          )}
        </>
      ),
    })
  }

  return [
    {
      chave: 'abertura',
      acento: PALETA.dourado,
      gatinho: 'jump',
      conteudo: (
        <div className="retro-abertura-corpo">
          <p className="retro-sobrancelha">
            <Icone nome="estrela" />{' '}
            {doMes ? 'Todo mês conta' : 'Todo semestre começa com um plano'}
          </p>
          <h2 className="retro-titulo">
            {doMes ? `Seu ${recorte.curto}` : 'Seu semestre'}
            <span className="retro-ponto">.</span>
          </h2>
          <p className="retro-divisor" aria-hidden="true">
            <span />
            <Icone nome="coracao" />
            <span />
          </p>
          <p className="retro-subtitulo">
            Estudar. Entregar. Respirar.
            <br />
            {doMes
              ? `Veja como foi ${recorte.titulo.toLowerCase()}.`
              : `Veja como foi o ${nomeDoSemestre(recorte.semestre)}.`}
          </p>
          <p className="retro-resumo">
            {dados.materias
              ? `${plural(dados.materias, 'matéria', 'matérias')} · ${plural(dados.total, 'entrega', 'entregas')}`
              : `Ainda sem matérias neste ${palavra}`}
          </p>
        </div>
      ),
    },
    ...etapas.map((etapa, indice) => ({
      ...etapa,
      conteudo: (
        <Cartao
          numero={String(indice + 1).padStart(2, '0')}
          rotulo={etapa.rotulo}
          icone={etapa.icone}
        >
          {etapa.corpo}
        </Cartao>
      ),
    })),
    {
      chave: 'perfil',
      acento: PALETA.dourado,
      gatinho: 'idle_blink',
      conteudo: (
        <div className="retro-perfil-corpo">
          <p className="retro-sobrancelha">
            <Icone nome="estrela" /> Seu perfil de estudante
          </p>
          <p className="retro-emoji" aria-hidden="true">
            {dados.perfil.emoji}
          </p>
          <h2 className="retro-titulo retro-titulo-perfil">
            {dados.perfil.nome}
            <span className="retro-ponto">.</span>
          </h2>
          <blockquote className="retro-citacao">
            <span className="retro-aspas" aria-hidden="true">
              “
            </span>
            {dados.perfil.texto}
            <Icone nome="coracao" className="retro-citacao-coracao" />
          </blockquote>
        </div>
      ),
    },
    { chave: 'final', acento: PALETA.marinho, final: true },
  ]
}

/** Enfeites do papel: nuvens, círculos finos, pontinhos e brilhos. */
function Enfeites() {
  return (
    <div className="retro-enfeites" aria-hidden="true">
      <span className="retro-nuvem retro-nuvem-1" />
      <span className="retro-nuvem retro-nuvem-2" />
      <span className="retro-circulos" />
      <span className="retro-pontos" />
      <span className="retro-sol" />
      <svg
        className="retro-trilha"
        viewBox="0 0 300 560"
        preserveAspectRatio="none"
      >
        <path d="M250 -10 C 300 90, 120 120, 170 220 S 40 330, 120 420 S 220 520, 160 580" />
      </svg>
    </div>
  )
}

/** Avião de papel (abertura), puxando a trilha tracejada. */
function Aviao() {
  return (
    <svg className="retro-aviao" viewBox="0 0 120 90" aria-hidden="true">
      <path d="M4 40 L116 4 L60 86 L48 56 Z" fill="#ffffff" />
      <path d="M116 4 L48 56 L60 86" fill="#e9e3d8" />
      <path d="M116 4 L48 56 L30 50 Z" fill="#f4efe6" />
      <path
        d="M4 40 L116 4 L60 86 L48 56 Z M116 4 L48 56"
        fill="none"
        stroke="#d9d0c0"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Retrospectiva do semestre em stories (como as retrospectivas de fim de
 * ano dos apps): um cartão por vez, passando sozinho, com a barrinha de
 * progresso no alto. Toque à direita avança, à esquerda volta; setas do
 * teclado também. No fim, a imagem pronta para os stories do Instagram.
 */
export default function Retrospectiva({
  materias,
  tarefas,
  recorte,
  aoFechar,
}) {
  const dados = useMemo(
    () =>
      calcularRetrospectiva({
        materias,
        tarefas:
          recorte.tipo === 'mes' ? tarefasDoMes(tarefas, recorte) : tarefas,
        tipo: recorte.tipo,
      }),
    [materias, tarefas, recorte],
  )
  const stories = useMemo(() => montarStories(dados, recorte), [dados, recorte])
  const [atual, setAtual] = useState(0)
  const [pausado, setPausado] = useState(false)
  const { mascote } = usePreferencias()
  const gato = ehGato(mascote) ? mascote : 'gato01'
  const story = stories[atual]
  const fechar = useRef(null)

  const avancar = () =>
    setAtual((indice) => Math.min(stories.length - 1, indice + 1))
  const voltar = () => setAtual((indice) => Math.max(0, indice - 1))

  // Passa sozinho (menos no último, que tem os botões)
  useEffect(() => {
    if (pausado || story.final) return undefined

    const tempo = setTimeout(
      () => setAtual((indice) => Math.min(stories.length - 1, indice + 1)),
      DURACAO_MS,
    )

    return () => clearTimeout(tempo)
  }, [atual, pausado, story.final, stories.length])

  useEffect(() => {
    fechar.current?.focus()

    function tecla(evento) {
      if (evento.key === 'Escape') aoFechar()
      if (evento.key === 'ArrowRight')
        setAtual((indice) => Math.min(stories.length - 1, indice + 1))
      if (evento.key === 'ArrowLeft')
        setAtual((indice) => Math.max(0, indice - 1))
    }

    window.addEventListener('keydown', tecla)

    return () => window.removeEventListener('keydown', tecla)
  }, [aoFechar, stories.length])

  return createPortal(
    <div className="retro-fundo" onClick={aoFechar}>
      <section
        className={`retro retro-${story.chave}`}
        style={{ '--acento': story.acento }}
        role="dialog"
        aria-modal="true"
        aria-label={`Retrospectiva · ${recorte.titulo}`}
        onClick={(evento) => evento.stopPropagation()}
        onPointerDown={() => setPausado(true)}
        onPointerUp={() => setPausado(false)}
        onPointerLeave={() => setPausado(false)}
      >
        <div className="retro-progresso" aria-hidden="true">
          {stories.map((item, indice) => (
            <span
              key={item.chave}
              className={
                indice < atual ? 'feito' : indice === atual ? 'agora' : ''
              }
            >
              {indice === atual && !story.final && (
                <i
                  key={atual}
                  style={{
                    animationDuration: `${DURACAO_MS}ms`,
                    animationPlayState: pausado ? 'paused' : 'running',
                  }}
                />
              )}
            </span>
          ))}
        </div>

        <button
          ref={fechar}
          type="button"
          className="retro-fechar"
          aria-label="Fechar a retrospectiva"
          onClick={aoFechar}
        >
          ×
        </button>

        <Enfeites />
        {story.chave === 'abertura' && <Aviao />}

        <div className="retro-conteudo" key={story.chave} aria-live="polite">
          {story.final ? (
            <Final dados={dados} recorte={recorte} />
          ) : (
            story.conteudo
          )}
        </div>

        <p className="retro-rodape" aria-hidden="true">
          Seu {recorte.tipo === 'mes' ? 'mês' : 'semestre'}. Seu ritmo.{' '}
          <Icone nome="coracao" />
        </p>

        {story.gatinho && (
          <div className="retro-gatinho">
            <Sprite gato={gato} animacao={story.gatinho} fps={7} escala={3} />
          </div>
        )}

        {/* Toque nas laterais: à esquerda volta, à direita avança */}
        {atual > 0 && (
          <button
            type="button"
            className="retro-lado retro-lado-voltar"
            aria-label="Story anterior"
            onClick={voltar}
          />
        )}
        {!story.final && (
          <button
            type="button"
            className="retro-lado retro-lado-avancar"
            aria-label="Próximo story"
            onClick={avancar}
          />
        )}
      </section>
    </div>,
    document.body,
  )
}

/** O último: a imagem pronta para os stories, para compartilhar ou baixar. */
function Final({ dados, recorte }) {
  const [imagem, setImagem] = useState(null)
  const [aviso, setAviso] = useState('')
  const { titulo, arquivo } = recorte

  useEffect(() => {
    let ativo = true
    let endereco

    imagemDoStory({ dados, titulo })
      .then((pronta) => {
        if (!ativo || !pronta) return
        endereco = URL.createObjectURL(pronta)
        setImagem({ pronta, endereco })
      })
      .catch(() => {
        // Sem canvas (navegador muito antigo): fica só sem a prévia
      })

    return () => {
      ativo = false
      if (endereco) URL.revokeObjectURL(endereco)
    }
  }, [dados, titulo])

  async function compartilhar() {
    const resultado = await compartilharStory({
      dados,
      titulo,
      arquivo,
    }).catch(() => 'erro')

    setAviso(
      resultado === 'baixado'
        ? 'Imagem salva! É só postar nos stories.'
        : resultado === 'compartilhado'
          ? 'Pronto, foi!'
          : resultado === 'erro'
            ? 'Não deu para montar a imagem aqui.'
            : '',
    )
  }

  return (
    <div className="retro-final">
      <p className="retro-sobrancelha">
        <Icone nome="estrela" /> Pronto para postar
      </p>
      <h2 className="retro-titulo retro-titulo-final">
        Seu {recorte.tipo === 'mes' ? 'mês' : 'semestre'} em um story
        <span className="retro-ponto">.</span>
      </h2>
      <div className="retro-previa">
        {imagem ? (
          <img
            src={imagem.endereco}
            alt={`Retrospectiva ${titulo}: ${dados.perfil.nome}, ${dados.concluidas} entregas concluídas`}
          />
        ) : (
          <span className="retro-carregando">Montando a imagem…</span>
        )}
      </div>
      <div className="retro-acoes">
        <button
          type="button"
          className="retro-botao retro-botao-forte"
          onClick={compartilhar}
          disabled={!imagem}
        >
          Compartilhar nos stories
        </button>
        <button
          type="button"
          className="retro-botao"
          onClick={() =>
            imagem && baixar(imagem.pronta, `retrospectiva-${arquivo}.png`)
          }
          disabled={!imagem}
        >
          Baixar imagem
        </button>
      </div>
      <p className="retro-aviso" role="status">
        {aviso}
      </p>
    </div>
  )
}

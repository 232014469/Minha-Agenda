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
import '../../shared/cores.css'
import './Retrospectiva.css'

/** Quanto tempo cada story fica na tela antes de passar sozinho. */
const DURACAO_MS = 6500

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

/** Os stories do semestre (ou do mês), só com o que tem dado para mostrar. */
function montarStories(dados, recorte) {
  const doMes = recorte.tipo === 'mes'
  const palavra = doMes ? 'mês' : 'semestre'

  const stories = [
    {
      chave: 'abertura',
      cor: 'lilas',
      gatinho: 'jump',
      conteudo: (
        <>
          <p className="retro-pequeno">Wolf Study apresenta</p>
          <h2 className="retro-gigante">
            {doMes ? 'Seu mês de' : 'Seu semestre'}
            <br />
            {doMes ? recorte.curto : nomeDoSemestre(recorte.semestre)}
          </h2>
          <p className="retro-texto">
            {dados.materias
              ? `${plural(dados.materias, 'matéria', 'matérias')}, ${plural(dados.total, 'entrega', 'entregas')} e muita história. Bora relembrar?`
              : `Ainda não tem matéria neste ${palavra}, mas dá para espiar.`}
          </p>
        </>
      ),
    },
  ]

  if (dados.total) {
    stories.push({
      chave: 'entregas',
      cor: 'amarelo',
      conteudo: (
        <>
          <p className="retro-pequeno">Você concluiu</p>
          <p className="retro-numero">{dados.concluidas}</p>
          <p className="retro-texto">
            de {plural(dados.total, 'entrega', 'entregas')} do {palavra}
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
          {dados.provas > 0 && (
            <p className="retro-texto">
              Entre elas, {plural(dados.provas, 'prova', 'provas')}.{' '}
              {dados.naoRealizadas === 0 && 'E nenhuma ficou para trás!'}
            </p>
          )}
        </>
      ),
    })
  }

  if (dados.pontualidade !== null) {
    stories.push({
      chave: 'pontualidade',
      cor: 'laranja',
      conteudo: (
        <>
          <p className="retro-pequeno">Entregue no prazo</p>
          <p className="retro-numero">{dados.pontualidade}%</p>
          <p className="retro-texto">
            {dados.naUltimaHora > 0
              ? `${plural(dados.naUltimaHora, 'delas saiu', 'delas saíram')} nas últimas 24 horas. Emoção até o fim!`
              : 'E nada de correria na véspera. Que tranquilidade!'}
          </p>
        </>
      ),
    })
  }

  if (dados.campea) {
    stories.push({
      chave: 'materia',
      cor: dados.campea.materia.cor,
      conteudo: (
        <>
          <p className="retro-pequeno">A matéria que mais te ocupou</p>
          <h2 className="retro-grande">{dados.campea.materia.nome}</h2>
          <p className="retro-texto">
            {plural(
              dados.campea.feitas,
              'entrega concluída',
              'entregas concluídas',
            )}{' '}
            de {dados.campea.total}. Ela foi a protagonista do {palavra}.
          </p>
        </>
      ),
    })
  }

  if (dados.semanaPuxada) {
    stories.push({
      chave: 'semana',
      cor: 'azul',
      conteudo: (
        <>
          <p className="retro-pequeno">Sua semana mais puxada</p>
          <h2 className="retro-grande">
            Semana de {diaEMes(dados.semanaPuxada.inicio)}
          </h2>
          <p className="retro-numero retro-numero-medio">
            {dados.semanaPuxada.quantas}
          </p>
          <p className="retro-texto">
            {dados.semanaPuxada.quantas === 1 ? 'entrega' : 'entregas'} em sete
            dias.
            {dados.diaCorrido &&
              ` E o dia que mais teve prazo foi ${dados.diaCorrido.nome}.`}
          </p>
        </>
      ),
    })
  }

  if (dados.materias && dados.horasDeFalta !== null) {
    stories.push({
      chave: 'faltas',
      cor: 'verde',
      gatinho: dados.horasDeFalta === 0 ? 'sit' : 'liedown',
      conteudo: (
        <>
          <p className="retro-pequeno">Faltas no semestre</p>
          <p className="retro-numero">{dados.horasDeFalta} h</p>
          <p className="retro-texto">
            {dados.horasDeFalta === 0
              ? 'Presença perfeita! Nenhuma falta em nenhuma matéria.'
              : `${plural(dados.semFaltas, 'matéria ficou', 'matérias ficaram')} sem nenhuma falta.${
                  dados.maisFaltas
                    ? ` A que mais faltou foi ${dados.maisFaltas.materia.nome}.`
                    : ''
                }`}
          </p>
        </>
      ),
    })
  }

  if (dados.mediaGeral !== null) {
    stories.push({
      chave: 'notas',
      cor: 'rosa',
      conteudo: (
        <>
          <p className="retro-pequeno">Média das suas notas</p>
          <p className="retro-numero">
            {String(dados.mediaGeral).replace('.', ',')}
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

  stories.push({
    chave: 'perfil',
    cor: 'anil',
    gatinho: 'idle_blink',
    conteudo: (
      <>
        <p className="retro-pequeno">Seu perfil de estudante</p>
        <p className="retro-emoji" aria-hidden="true">
          {dados.perfil.emoji}
        </p>
        <h2 className="retro-grande">{dados.perfil.nome}</h2>
        <p className="retro-texto">{dados.perfil.texto}</p>
      </>
    ),
  })

  stories.push({ chave: 'final', cor: 'cinza', final: true })

  return stories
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
        className={`retro materia-cor-${story.cor} retro-${story.chave}`}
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

        <div className="retro-decoracao" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>

        <div className="retro-conteudo" key={story.chave} aria-live="polite">
          {story.final ? (
            <Final dados={dados} recorte={recorte} />
          ) : (
            story.conteudo
          )}
        </div>

        {story.gatinho && (
          <div className="retro-gatinho">
            <Sprite gato={gato} animacao={story.gatinho} fps={7} escala={4} />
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
      <p className="retro-pequeno">
        {recorte.tipo === 'mes' ? 'Seu mês' : 'Seu semestre'} em um story
      </p>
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

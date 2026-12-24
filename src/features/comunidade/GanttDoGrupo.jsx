import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import MenuDeOpcoes from '../../shared/components/MenuDeOpcoes'
import {
  antecessoresDe,
  dependentesDe,
  diaDe,
  ligarDependencia,
  semanasDoMes,
  montarGantt,
  proximaSprint,
  setasDoGantt,
  somarDias,
  textoDoDia,
} from './gantt'
import {
  apagarItem,
  CORES_DOS_MEMBROS,
  guardarItem,
  novoId,
  vivos,
} from './grupo'
import { IniciaisDeQuemFaz, LegendaDeQuemFaz, QuemFaz } from './MarcasDeQuemFaz'
import { nomesDeQuemFaz, pinturaDaBarra, quemFaz } from './pinturaDeQuemFaz'
import RelatorioDoGantt from './RelatorioDoGantt'
import {
  acompanharPrincipal,
  encaixarNoPeriodo,
  organizarSubtarefas,
  paiDe,
  periodoDaPrincipal,
  principaisPossiveis,
  progressoDas,
} from './subtarefas'
import { sprintDoPrazo } from './cargaDoGrupo'
import { EscolherQuemFaz } from './EscolherQuemFaz'
import { useNoCelular } from './useNoCelular'
import './GanttDoGrupo.css'

const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

// Zoom do cronograma: largura de cada dia, em pixels
const ZOOM_MINIMO = 4
const ZOOM_MAXIMO = 120
const NIVEIS_DE_ZOOM = [6, 10, 16, 26, 38, 56, 80, 120]

const nomeDoMes = (data) => {
  const mes = data.toLocaleDateString('pt-BR', { month: 'long' })

  return `${mes[0].toUpperCase()}${mes.slice(1)} ${data.getFullYear()}`
}

const curta = (texto) =>
  diaDe(texto)?.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  }) ?? ''

/**
 * Gantt do grupo: cada sprint (do tamanho que o grupo quiser) é uma linha
 * de resumo, com quanto já foi feito, e embaixo dela as tarefas do quadro
 * com prazo; do grupo todo ou de um integrante.
 */
export default function GanttDoGrupo({ grupo, eu, membros, membroDe, mudar }) {
  const [vista, setVista] = useState('cronograma')
  const [filtro, setFiltro] = useState(null)
  const [fechados, setFechados] = useState(() => new Set())
  const [janela, setJanela] = useState(null)
  // Ligando uma dependência arrastando a bolinha da ponta de uma barra: da
  // ponta direita sai o que vem depois, da esquerda o que vem antes. A linha
  // tracejada vai da ponta até o mouse (`linha`); `sobre` é a barra embaixo
  const [ligando, setLigando] = useState(null)
  const [avisoDaLigacao, setAvisoDaLigacao] = useState('')
  // A janelinha das dependências de uma tarefa (clique na bolinha)
  const [dependencias, setDependencias] = useState(null)
  // Arrastando uma barra: pelo começo, pelo fim ou inteira (pelo meio)
  const [arrasto, setArrasto] = useState(null)
  // No celular o cronograma é só para ver: mudar, só pelo computador
  const soLeitura = useNoCelular()
  const sprints = vivos(grupo.sprints)
  // Cada sprint pode ter a sua cor: as barras das tarefas dela usam essa cor
  const corDaSprint = new Map(
    sprints
      .filter((sprint) => sprint.cor)
      .map((sprint) => [sprint.id, sprint.cor]),
  )
  const gantt = montarGantt({
    sprints,
    cartoes: vivos(grupo.cartoes),
    membro: filtro,
  })
  const coluna = (indice) => indice + 2
  const abrir = (tipo, item) => (evento) => {
    // Só para ver: abre os detalhes do que já existe, nada de criar
    if (soLeitura && !item.id) return
    setJanela({
      tipo: soLeitura ? `ver-${tipo}` : tipo,
      item,
      origem: evento.currentTarget.getBoundingClientRect(),
    })
  }
  const alternar = (id) =>
    setFechados((atuais) => {
      const novos = new Set(atuais)

      if (novos.has(id)) novos.delete(id)
      else novos.add(id)

      return novos
    })
  const dias = Array.from({ length: gantt.dias }, (_, indice) =>
    somarDias(gantt.inicio, indice),
  )

  // As linhas, na ordem: sprint e, se aberta, as tarefas dela
  // A tarefa como fica com o arrasto (em dias) aplicado
  function arrastada(tarefa) {
    if (arrasto?.id !== tarefa.cartao.id || !arrasto.delta) return tarefa

    const limite = (valor) => Math.min(gantt.dias - 1, Math.max(0, valor))
    const { modo, delta } = arrasto

    if (tarefa.marco) {
      const dia = limite(tarefa.ate + delta)

      return { ...tarefa, de: dia, ate: dia }
    }

    let de = limite(tarefa.de + (modo === 'fim' ? 0 : delta))
    let ate = limite(tarefa.ate + (modo === 'inicio' ? 0 : delta))

    if (de > ate) {
      if (modo === 'inicio') de = ate
      else ate = de
    }

    return { ...tarefa, de, ate }
  }

  function larguraDoDia() {
    const [primeiro, segundo] =
      quadro.current?.querySelectorAll('.gantt-dia') ?? []

    return primeiro && segundo
      ? segundo.getBoundingClientRect().left -
          primeiro.getBoundingClientRect().left
      : 34
  }

  function salvarDatas(tarefa) {
    const dia = (coluna) => textoDoDia(somarDias(gantt.inicio, coluna))

    const depois = {
      ...tarefa.cartao,
      ...(tarefa.marco ? {} : { inicio: dia(tarefa.de) }),
      prazo: `${dia(tarefa.ate)}T${tarefa.cartao.prazo.slice(11) || '23:59:00'}`,
    }

    // Se é uma principal, as subtarefas andam junto (e cabem no período)
    mudar((atual) =>
      acompanharPrincipal(
        guardarItem(atual, 'cartoes', depois),
        tarefa.cartao,
        depois,
      ),
    )
  }

  // Subtarefas: logo embaixo da principal (na sprint dela), recuadas
  const cartoesVivos = vivos(grupo.cartoes)
  const vivosPorId = new Map(cartoesVivos.map((cartao) => [cartao.id, cartao]))
  const { filhas: subtarefasDe } = organizarSubtarefas(cartoesVivos)
  const noGantt = new Map(
    gantt.tarefas.map((tarefa) => [tarefa.cartao.id, tarefa]),
  )
  const principalNoGantt = (tarefa) => {
    const pai = paiDe(tarefa.cartao, vivosPorId)

    return pai && noGantt.has(pai) ? pai : null
  }
  const subsNoGantt = new Map()

  for (const tarefa of gantt.tarefas) {
    const pai = principalNoGantt(tarefa)

    if (!pai) continue
    if (!subsNoGantt.has(pai)) subsNoGantt.set(pai, [])
    subsNoGantt.get(pai).push(tarefa)
  }

  // A subtarefa como fica com o arrasto: anda junto quando a principal anda
  // inteira e nunca sai do período dela
  function subArrastada(sub, principal) {
    const pai = arrastada(principal)
    let { de, ate } = arrastada(sub)

    if (arrasto?.id === principal.cartao.id && arrasto.modo === 'mover') {
      de += arrasto.delta
      ate += arrasto.delta
    }

    const duracao = ate - de

    if (ate > pai.ate) {
      ate = pai.ate
      de = ate - duracao
    }
    if (de < pai.de) de = pai.de
    if (ate < de) ate = Math.min(de + duracao, pai.ate)

    return { ...sub, de, ate }
  }

  const linhaDaTarefa = (tarefa, principal = null) => ({
    tipo: 'tarefa',
    id: tarefa.cartao.id,
    tarefa: principal ? subArrastada(tarefa, principal) : arrastada(tarefa),
    sub: Boolean(principal),
  })
  /**
   * As subtarefas da principal arrumadas em faixas: as que não se cruzam no
   * tempo dividem a mesma linha; a que não cabe desce para a próxima. As
   * faixas são montadas com as datas salvas (não as do arrasto), para nada
   * pular de linha enquanto arrasta.
   */
  function faixasDasSubtarefas(principal) {
    const subs = (subsNoGantt.get(principal.cartao.id) ?? []).sort(
      (a, b) => a.de - b.de || a.ate - b.ate,
    )
    const faixas = []

    for (const sub of subs) {
      const faixa = faixas.find((atual) => atual.at(-1).ate < sub.de)

      if (faixa) faixa.push(sub)
      else faixas.push([sub])
    }

    return faixas.map((faixa, indice) => ({
      tipo: 'faixa',
      id: `faixa-${principal.cartao.id}-${indice}`,
      // As subtarefas ficam com a cor da sprint da principal
      tarefas: faixa.map((sub) => ({
        ...subArrastada(sub, principal),
        sprintId: principal.sprintId,
      })),
    }))
  }

  const linhas = gantt.grupos.flatMap((bloco) => {
    const id = bloco.sprint?.id ?? 'sem-sprint'

    return [
      { tipo: 'sprint', id, bloco },
      ...(fechados.has(id)
        ? []
        : bloco.tarefas
            .filter((tarefa) => !principalNoGantt(tarefa))
            .flatMap((tarefa) => [
              linhaDaTarefa(tarefa),
              ...faixasDasSubtarefas(tarefa),
            ])),
    ]
  })
  const fimDasLinhas = 3 + Math.max(linhas.length, 1)
  const tarefasDaLinha = (linha) =>
    linha.tipo === 'tarefa'
      ? [linha.tarefa]
      : linha.tipo === 'faixa'
        ? linha.tarefas
        : []
  const novaTarefa = (extra) => ({
    id: null,
    titulo: '',
    responsaveis: [filtro ?? eu],
    inicio: '',
    prazo: '',
    depende: [],
    ...extra,
  })
  const quadro = useRef(null)
  const rolagem = useRef(null)
  // null: encaixa na tela (cada dia com pelo menos 26 px); número: px por dia
  const [zoom, setZoom] = useState(null)
  const [telaCheia, setTelaCheia] = useState(false)
  // O dia que estava sob o mouse (ou no meio) fica no mesmo lugar ao dar zoom
  const ancora = useRef(null)
  const zoomPelaRoda = useRef(null)

  function larguraDaColunaDeNomes() {
    return quadro.current?.querySelector('.gantt-canto')?.offsetWidth ?? 200
  }

  function aplicarZoom(novo, xNaTela) {
    const caixa = rolagem.current

    if (!caixa) return

    const nomes = larguraDaColunaDeNomes()
    const x = xNaTela ?? (caixa.clientWidth + nomes) / 2

    ancora.current = {
      dia: (caixa.scrollLeft + x - nomes) / larguraDoDia(),
      x,
      nomes,
    }
    setZoom(Math.min(ZOOM_MAXIMO, Math.max(ZOOM_MINIMO, novo)))
  }

  function passoDeZoom(direcao) {
    const atual = larguraDoDia()
    const proximo =
      direcao > 0
        ? (NIVEIS_DE_ZOOM.find((nivel) => nivel > atual + 0.5) ?? ZOOM_MAXIMO)
        : ([...NIVEIS_DE_ZOOM].reverse().find((nivel) => nivel < atual - 0.5) ??
          ZOOM_MINIMO)

    aplicarZoom(proximo)
  }

  function ajustarATela() {
    const caixa = rolagem.current

    if (!caixa) return

    const nomes = larguraDaColunaDeNomes()

    ancora.current = { dia: 0, x: nomes, nomes }
    setZoom(Math.max(ZOOM_MINIMO, (caixa.clientWidth - nomes - 2) / gantt.dias))
  }

  // Depois do zoom, rola para o dia da âncora voltar ao mesmo lugar
  useLayoutEffect(() => {
    const caixa = rolagem.current
    const ponto = ancora.current

    if (!caixa || !ponto) return
    ancora.current = null
    caixa.scrollLeft = ponto.nomes + ponto.dia * larguraDoDia() - ponto.x
  })

  // Esc sai da tela cheia (se não houver uma janelinha aberta por cima)
  useEffect(() => {
    if (!telaCheia) return undefined

    function tecla(evento) {
      if (evento.key === 'Escape' && !document.querySelector('.janela-fundo')) {
        setTelaCheia(false)
      }
    }

    document.addEventListener('keydown', tecla)

    return () => document.removeEventListener('keydown', tecla)
  }, [telaCheia])

  // A janelinha das dependências fecha com Esc ou clicando fora dela
  useEffect(() => {
    if (!dependencias) return undefined

    function tecla(evento) {
      if (evento.key !== 'Escape') return
      evento.stopImmediatePropagation()
      setDependencias(null)
    }

    function fora(evento) {
      if (!evento.target.closest('.gantt-deps, .gantt-ponta')) {
        setDependencias(null)
      }
    }

    document.addEventListener('keydown', tecla, true)
    document.addEventListener('pointerdown', fora, true)

    return () => {
      document.removeEventListener('keydown', tecla, true)
      document.removeEventListener('pointerdown', fora, true)
    }
  }, [dependencias])

  // O aviso do que foi ligado some sozinho depois de uns segundos
  useEffect(() => {
    if (!avisoDaLigacao) return undefined

    const relogio = setTimeout(() => setAvisoDaLigacao(''), 5000)

    return () => clearTimeout(relogio)
  }, [avisoDaLigacao])

  const tituloDe = (id) =>
    vivos(grupo.cartoes).find((outro) => outro.id === id)?.titulo ?? ''

  // `depois` passa a depender de `antes` (se já dependia, desfaz, a não ser
  // com `desfazer: false`)
  function ligar(antes, depois, { desfazer = true } = {}) {
    const { resultado, depende } = ligarDependencia(
      vivos(grupo.cartoes),
      antes,
      depois,
    )

    if (resultado === 'mesma') return
    if (resultado === 'desligada' && !desfazer) return
    if (resultado === 'ciclo') {
      setAvisoDaLigacao(
        `“${tituloDe(depois)}” já vem antes de “${tituloDe(antes)}”: as duas ficariam esperando uma pela outra.`,
      )
      return
    }
    setAvisoDaLigacao(
      resultado === 'ligada'
        ? `“${tituloDe(depois)}” agora depende de “${tituloDe(antes)}”.`
        : `“${tituloDe(depois)}” não depende mais de “${tituloDe(antes)}”.`,
    )
    mudar((atual) => {
      const cartao = atual.cartoes.find((outro) => outro.id === depois)

      return cartao
        ? guardarItem(atual, 'cartoes', { ...cartao, depende })
        : atual
    })
  }

  // Tira a dependência: `depois` deixa de esperar por `antes`
  function desligar(antes, depois) {
    mudar((atual) => {
      const cartao = atual.cartoes.find((outro) => outro.id === depois)

      return cartao
        ? guardarItem(atual, 'cartoes', {
            ...cartao,
            depende: (cartao.depende ?? []).filter((id) => id !== antes),
          })
        : atual
    })
  }

  function abrirDependencias(evento, cartao) {
    const caixa = evento.currentTarget.getBoundingClientRect()

    setDependencias({
      id: cartao.id,
      x: caixa.left + caixa.width / 2,
      y: caixa.bottom + 8,
    })
  }

  // A bolinha da ponta: apertou, começa a ligar (a linha segue o mouse)
  function comecarALigar(evento, cartao, lado) {
    if (evento.button !== 0) return
    evento.preventDefault()
    evento.stopPropagation()
    evento.currentTarget.setPointerCapture?.(evento.pointerId)

    const tarefas = vivos(grupo.cartoes)

    setDependencias(null)
    setAvisoDaLigacao('')
    setLigando({
      de: cartao.id,
      lado,
      x0: evento.clientX,
      y0: evento.clientY,
      moveu: false,
      sobre: null,
      linha: null,
      // Ela mesma não; e nem o que fecharia um ciclo
      naoPode: new Set([
        cartao.id,
        ...(lado === 'depois'
          ? antecessoresDe(cartao.id, tarefas)
          : dependentesDe(cartao.id, tarefas)),
      ]),
    })
  }

  function moverALigacao(evento) {
    if (!ligando) return

    const elemento = quadro.current
    const origem = elemento && caixaDaBarra(elemento, ligando.de)

    if (!origem) return

    const caixa = elemento.getBoundingClientRect()
    const moveu =
      ligando.moveu ||
      Math.hypot(evento.clientX - ligando.x0, evento.clientY - ligando.y0) > 4
    const sobre =
      document
        .elementFromPoint(evento.clientX, evento.clientY)
        ?.closest('[data-barra]')?.dataset.barra ?? null

    setLigando(
      (atual) =>
        atual && {
          ...atual,
          moveu,
          sobre,
          linha: {
            x1: atual.lado === 'depois' ? origem.right : origem.left,
            y1: origem.top + origem.height / 2,
            x2: evento.clientX - caixa.left,
            y2: evento.clientY - caixa.top,
          },
        },
    )
  }

  // Soltou: em cima de outra barra, liga; sem arrastar (um clique), abre as
  // dependências da tarefa
  function terminarALigacao(evento, cartao) {
    const atual = ligando

    setLigando(null)
    if (!atual) return
    if (!atual.moveu) {
      abrirDependencias(evento, cartao)
      return
    }
    if (!atual.sobre || atual.sobre === atual.de) return
    if (atual.lado === 'depois') ligar(atual.de, atual.sobre)
    else ligar(atual.sobre, atual.de)
  }

  // Ctrl (ou Cmd) + roda do mouse, ou pinça no trackpad: zoom contínuo
  useEffect(() => {
    zoomPelaRoda.current = (evento) => {
      const caixa = rolagem.current

      aplicarZoom(
        larguraDoDia() * Math.exp(-evento.deltaY * 0.0025),
        evento.clientX - caixa.getBoundingClientRect().left,
      )
    }
  })

  useEffect(() => {
    const caixa = rolagem.current

    if (!caixa) return undefined

    function roda(evento) {
      if (!evento.ctrlKey && !evento.metaKey) return
      evento.preventDefault()
      zoomPelaRoda.current?.(evento)
    }

    caixa.addEventListener('wheel', roda, { passive: false })

    return () => caixa.removeEventListener('wheel', roda)
  }, [vista])
  const todas = vivos(grupo.cartoes)

  /** O nome (na coluna da esquerda) e a barra de uma tarefa. */
  function pecasDaTarefa(tarefa, gridRow, sub, iniciaisDentro = false) {
    const { cartao } = tarefa
    const subsDela = subtarefasDe.get(cartao.id)
    const progressoDela = subsDela ? progressoDas(subsDela) : null
    const arrastando = arrasto?.id === cartao.id
    const quem = quemFaz(cartao, grupo.membros)
    const pintura = pinturaDaBarra(
      quem,
      cartao.coluna === 'fazendo',
      corDaSprint.get(tarefa.sprintId),
    )
    const nomes = nomesDeQuemFaz(quem)
    const descricao = `${cartao.titulo} · ${
      tarefa.marco
        ? `entrega ${curta(cartao.prazo)}`
        : `${curta(textoDoDia(somarDias(gantt.inicio, tarefa.de)))} a ${curta(cartao.prazo)}`
    }${nomes ? ` · ${nomes}` : ''}${cartao.coluna === 'feito' ? ' · feita' : ''}`

    return [
      <button
        key={`nome-${cartao.id}`}
        type="button"
        className={`gantt-nome gantt-nome-tarefa${sub ? ' gantt-nome-sub' : ''}`}
        style={{ gridRow }}
        title={descricao}
        onClick={abrir('tarefa', cartao)}
      >
        {sub && <span className="gantt-sub-marca" aria-hidden="true" />}
        <QuemFaz quem={quem} />
        <span className="gantt-nome-texto">{cartao.titulo}</span>
        {progressoDela && (
          <span
            className="gantt-sub-progresso"
            title={`${progressoDela.feitas} de ${progressoDela.total} subtarefas feitas`}
          >
            {progressoDela.feitas}/{progressoDela.total}
          </span>
        )}
      </button>,
      <button
        key={`barra-${cartao.id}`}
        data-barra={cartao.id}
        type="button"
        className={`gantt-tarefa ${pintura.className}${
          tarefa.marco ? ' marco' : ''
        }${arrastando ? ' arrastando' : ''}${cartao.coluna === 'feito' ? ' feita' : ''}${soLeitura ? ' so-leitura' : ''}${sub ? ' sub' : ''}${
          ligando?.moveu
            ? ligando.de === cartao.id
              ? ' ligando-origem'
              : ligando.naoPode.has(cartao.id)
                ? ' ligando-nao'
                : ligando.sobre === cartao.id
                  ? ' ligando-sobre'
                  : ''
            : ''
        }`}
        style={{
          ...pintura.style,
          gridRow,
          gridColumn: `${coluna(tarefa.de)} / ${coluna(tarefa.ate) + 1}`,
        }}
        title={
          arrastando || soLeitura
            ? undefined
            : `${descricao} (arraste para mudar as datas)`
        }
        aria-label={soLeitura ? descricao : `${descricao}. Mudar as datas`}
        onPointerDown={(evento) => {
          if (soLeitura || evento.button !== 0) return

          const caixa = evento.currentTarget.getBoundingClientRect()
          const x = evento.clientX - caixa.left
          const borda = Math.min(8, caixa.width / 4)

          evento.currentTarget.setPointerCapture?.(evento.pointerId)
          setArrasto({
            id: cartao.id,
            modo: tarefa.marco
              ? 'mover'
              : x < borda
                ? 'inicio'
                : x > caixa.width - borda
                  ? 'fim'
                  : 'mover',
            x0: evento.clientX,
            largura: larguraDoDia(),
            delta: 0,
            movido: false,
          })
        }}
        onPointerMove={(evento) => {
          if (soLeitura) return
          if (!arrastando) {
            // Nas pontas, o cursor mostra que dá para esticar
            const caixa = evento.currentTarget.getBoundingClientRect()
            const x = evento.clientX - caixa.left
            const borda = Math.min(8, caixa.width / 4)

            evento.currentTarget.style.cursor =
              !tarefa.marco && (x < borda || x > caixa.width - borda)
                ? 'ew-resize'
                : 'grab'

            return
          }

          const andou = evento.clientX - arrasto.x0
          const delta = Math.round(andou / arrasto.largura)

          if (
            delta !== arrasto.delta ||
            (!arrasto.movido && Math.abs(andou) > 3)
          ) {
            setArrasto({
              ...arrasto,
              delta,
              movido: arrasto.movido || Math.abs(andou) > 3,
            })
          }
        }}
        onPointerUp={(evento) => {
          if (!arrastando) return

          const { movido, delta } = arrasto

          setArrasto(null)
          if (!movido) abrir('tarefa', cartao)(evento)
          else if (delta) salvarDatas(tarefa)
        }}
        onPointerCancel={() => setArrasto(null)}
        onClick={(evento) => {
          // Pelo teclado (Enter/Espaço) ou, no celular, pelo toque
          if (soLeitura || evento.detail === 0) {
            abrir('tarefa', cartao)(evento)
          }
        }}
      >
        {iniciaisDentro && (
          <span className="gantt-titulo-dentro">{cartao.titulo}</span>
        )}
        {!tarefa.marco && cartao.coluna === 'feito' && '✓'}
        {arrastando && arrasto.movido && (
          <span className="gantt-arrasto-rotulo">
            {tarefa.marco
              ? curta(textoDoDia(somarDias(gantt.inicio, tarefa.ate)))
              : `${curta(textoDoDia(somarDias(gantt.inicio, tarefa.de)))} – ${curta(textoDoDia(somarDias(gantt.inicio, tarefa.ate)))}`}
          </span>
        )}
      </button>,
      // As bolinhas das pontas, ao passar o mouse na barra: arrastar a da
      // direita até outra tarefa faz ela vir depois desta; a da esquerda, vir
      // antes. Um clique numa bolinha abre as dependências, para tirar
      !soLeitura && (
        <Fragment key={`pontas-${cartao.id}`}>
          {['antes', 'depois'].map((lado) => {
            const dia = lado === 'antes' ? tarefa.de : tarefa.ate

            return (
              <button
                key={lado}
                type="button"
                className={`gantt-ponta ${lado}${tarefa.marco ? ' marco' : ''}${
                  ligando?.de === cartao.id && ligando.lado === lado
                    ? ' ativa'
                    : ''
                }`}
                style={{
                  gridRow,
                  gridColumn: `${coluna(dia)} / ${coluna(dia) + 1}`,
                }}
                title={
                  lado === 'depois'
                    ? 'Arraste até a tarefa que vem depois · clique para ver as dependências'
                    : 'Arraste até a tarefa que vem antes · clique para ver as dependências'
                }
                aria-label={`Dependências de “${cartao.titulo}”`}
                onPointerDown={(evento) => comecarALigar(evento, cartao, lado)}
                onPointerMove={moverALigacao}
                onPointerUp={(evento) => terminarALigacao(evento, cartao)}
                onPointerCancel={() => setLigando(null)}
                onClick={(evento) => {
                  // Pelo teclado (Enter/Espaço)
                  if (evento.detail === 0) abrirDependencias(evento, cartao)
                }}
              />
            )
          })}
        </Fragment>
      ),
      // Logo depois do fim da barra: as iniciais de quem faz e o nome da
      // tarefa (para não precisar olhar a coluna da esquerda). Se a próxima
      // barra da faixa vem colada, o nome vai dentro da barra
      iniciaisDentro ? (
        <IniciaisDeQuemFaz
          key={`quem-${cartao.id}`}
          quem={quem}
          className={`gantt-quem dentro${sub ? ' sub' : ''}`}
          style={{
            gridRow,
            gridColumn: `${coluna(tarefa.ate)} / ${coluna(tarefa.ate) + 1}`,
          }}
        />
      ) : (
        <span
          key={`quem-${cartao.id}`}
          className={`gantt-quem${sub ? ' sub' : ''}${tarefa.marco ? ' marco' : ''}${cartao.coluna === 'feito' ? ' feita' : ''}`}
          style={{
            gridRow,
            gridColumn: `${coluna(tarefa.ate)} / ${coluna(tarefa.ate) + 1}`,
          }}
          aria-hidden="true"
        >
          <IniciaisDeQuemFaz quem={quem} />
          <span className="gantt-rotulo">{cartao.titulo}</span>
        </span>
      ),
    ]
  }

  // A janelinha de uma tarefa ou sprint (a mesma no cronograma e no
  // calendário)
  const janelaAberta = janela && (
    <JanelaNaPagina
      origem={janela.origem}
      largura={janela.tipo.endsWith('sprint') ? 380 : 460}
      rotulo={janela.tipo.endsWith('sprint') ? 'Sprint' : 'Tarefa'}
      className="comu-janela"
      aoFechar={() => setJanela(null)}
    >
      {(fechar) =>
        janela.tipo.startsWith('ver-') ? (
          <VerNoGantt
            tipo={janela.tipo}
            item={janela.item}
            membroDe={membroDe}
            todas={todas}
            aoFechar={() => fechar()}
          />
        ) : janela.tipo === 'sprint' ? (
          <EditarSprint
            sprint={janela.item}
            aoCancelar={() => fechar()}
            aoSalvar={(sprint) =>
              fechar(() =>
                mudar((atual) =>
                  guardarItem(atual, 'sprints', {
                    ...sprint,
                    id: sprint.id ?? novoId(),
                  }),
                ),
              )
            }
            aoApagar={
              janela.item.id
                ? () =>
                    fechar(() =>
                      mudar((atual) =>
                        apagarItem(atual, 'sprints', janela.item.id),
                      ),
                    )
                : null
            }
          />
        ) : (
          <TarefaDoGantt
            cartao={janela.item}
            membros={membros}
            principais={principaisPossiveis(janela.item, todas)}
            cartoes={todas}
            sprints={sprints}
            outras={todas.filter(
              (outra) =>
                outra.id !== janela.item.id &&
                (!janela.item.id ||
                  !dependentesDe(janela.item.id, todas).has(outra.id)),
            )}
            aoCancelar={() => fechar()}
            aoSalvar={(dados) =>
              fechar(() =>
                mudar((atual) => {
                  const depois = janela.item.id
                    ? { ...janela.item, ...dados }
                    : {
                        id: novoId(),
                        coluna: 'afazer',
                        autor: eu,
                        ...dados,
                      }

                  return acompanharPrincipal(
                    guardarItem(atual, 'cartoes', depois),
                    janela.item,
                    depois,
                  )
                }),
              )
            }
          />
        )
      }
    </JanelaNaPagina>
  )

  // A pessoa escolhida no filtro (o nome aparece ao lado do ícone)
  const filtrado = membros.find((membro) => membro.id === filtro)

  // Filtro por pessoa: só o ícone; escolhida alguém, o nome aparece ao
  // lado, com o × para voltar ao grupo todo
  const filtroPorPessoa = (
    <div className="gantt-filtro">
      <span className={`gantt-filtro-icone${filtro ? ' ativo' : ''}`}>
        <MenuDeOpcoes
          rotulo="Filtrar por pessoa"
          icone="filtro"
          tamanho={17}
          valor={filtro ?? ''}
          opcoes={[
            { valor: '', titulo: 'Grupo todo' },
            ...membros.map((membro) => ({
              valor: membro.id,
              titulo: membro.nome,
            })),
          ]}
          aoMudar={(valor) => setFiltro(valor || null)}
        />
      </span>
      {filtrado && (
        <button
          type="button"
          className={`gantt-filtro-ativo materia-cor-${filtrado.cor}`}
          aria-label={`Tirar o filtro (${filtrado.nome})`}
          onClick={() => setFiltro(null)}
        >
          <span className="gantt-bolinha" aria-hidden="true" />
          {filtrado.nome}
          <span aria-hidden="true">×</span>
        </button>
      )}
    </div>
  )

  const trocaDeVista = (
    <div className="gantt-vistas" role="tablist" aria-label="Gantt">
      {[
        ['cronograma', 'Cronograma'],
        ['calendario', 'Calendário'],
        ['relatorio', 'Relatório'],
      ].map(([id, nome]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={vista === id}
          onClick={() => setVista(id)}
        >
          {nome}
        </button>
      ))}
    </div>
  )

  // Para quem se acha melhor num calendário: o mês com as tarefas em faixas
  if (vista === 'calendario') {
    return (
      <div className="gantt-area">
        {trocaDeVista}
        <CalendarioDoGantt
          tarefas={gantt.tarefas.map((tarefa) => ({
            ...tarefa,
            de: somarDias(gantt.inicio, tarefa.de),
            ate: somarDias(gantt.inicio, tarefa.ate),
          }))}
          membros={grupo.membros}
          filtro={filtroPorPessoa}
          semData={gantt.semData}
          aoAbrir={(cartao) => abrir('tarefa', cartao)}
        />
        {janelaAberta}
      </div>
    )
  }

  if (vista === 'relatorio') {
    return (
      <div className="gantt-area">
        <RelatorioDoGantt
          grupo={grupo}
          membros={membros}
          membroDe={membroDe}
          vistas={trocaDeVista}
        />
      </div>
    )
  }

  const cronograma = (
    <div className={`gantt-area${telaCheia ? ' gantt-tela-cheia' : ''}`}>
      {/* Uma linha só: o zoom à esquerda e as vistas à direita, logo abaixo
          do menu do grupo */}
      <div className="gantt-barra-de-cima">
        <div className="gantt-zoom" role="group" aria-label="Zoom">
          <button
            type="button"
            aria-label="Diminuir o zoom"
            title="Diminuir (ou Ctrl/Cmd + roda do mouse)"
            onClick={() => passoDeZoom(-1)}
          >
            −
          </button>
          <span aria-live="polite">
            {zoom ? `${Math.round((zoom / 34) * 100)}%` : 'auto'}
          </span>
          <button
            type="button"
            aria-label="Aumentar o zoom"
            title="Aumentar (ou Ctrl/Cmd + roda do mouse)"
            onClick={() => passoDeZoom(1)}
          >
            ＋
          </button>
          <button
            type="button"
            className="gantt-zoom-texto"
            title="O projeto inteiro na largura da tela"
            onClick={ajustarATela}
          >
            Ver tudo
          </button>
          {zoom !== null && (
            <button
              type="button"
              className="gantt-zoom-texto"
              title="Voltar ao tamanho normal"
              onClick={() => setZoom(null)}
            >
              Normal
            </button>
          )}
          <button
            type="button"
            className="gantt-zoom-texto"
            aria-pressed={telaCheia}
            title={
              telaCheia
                ? 'Sair da tela cheia (Esc)'
                : 'Ver o Gantt na tela toda'
            }
            onClick={() => setTelaCheia((atual) => !atual)}
          >
            {telaCheia ? '✕ Sair' : '⛶ Tela cheia'}
          </button>
        </div>
        {trocaDeVista}
      </div>

      {avisoDaLigacao && (
        <p className="gantt-ligando-dica" role="status">
          {avisoDaLigacao}{' '}
          <button
            type="button"
            className="comu-link"
            onClick={() => setAvisoDaLigacao('')}
          >
            Ok
          </button>
        </p>
      )}

      {dependencias &&
        createPortal(
          <JanelaDeDependencias
            id={dependencias.id}
            x={dependencias.x}
            y={dependencias.y}
            tarefas={vivos(grupo.cartoes)}
            membros={grupo.membros}
            aoLigar={ligar}
            aoDesligar={desligar}
            aoFechar={() => setDependencias(null)}
          />,
          document.body,
        )}

      <div className="gantt-rolagem" ref={rolagem}>
        <div
          className={`gantt${zoom !== null && zoom < 16 ? ' gantt-compacto' : ''}`}
          style={{
            '--dias': gantt.dias,
            ...(zoom !== null && { '--dia': `${zoom}px` }),
          }}
          ref={quadro}
        >
          {ligando?.moveu && ligando.linha && (
            <svg className="gantt-ligando-linha" aria-hidden="true">
              <line
                x1={ligando.linha.x1}
                y1={ligando.linha.y1}
                x2={ligando.linha.x2}
                y2={ligando.linha.y2}
              />
              <circle cx={ligando.linha.x1} cy={ligando.linha.y1} r="4" />
            </svg>
          )}
          <SetasDeDependencia
            quadro={quadro}
            // Muda a cada dia arrastado, zoom ou sprint aberta/fechada:
            // as setas acompanham a barra enquanto ela anda
            posicoes={`${zoom}|${linhas
              .map((linha) =>
                linha.tipo === 'sprint'
                  ? linha.id
                  : tarefasDaLinha(linha)
                      .map(
                        (tarefa) =>
                          `${tarefa.cartao.id}:${tarefa.de}-${tarefa.ate}`,
                      )
                      .join('+'),
              )
              .join(',')}`}
            setas={setasDoGantt(linhas.flatMap(tarefasDaLinha))}
          />
          {/* Fundo: fins de semana, divisa dos meses e hoje */}
          {dias.map((data, indice) =>
            [0, 6].includes(data.getDay()) ? (
              <div
                key={`fds-${indice}`}
                className="gantt-fds"
                style={{
                  gridRow: `2 / ${fimDasLinhas}`,
                  gridColumn: coluna(indice),
                }}
                aria-hidden="true"
              />
            ) : null,
          )}
          {gantt.meses.slice(1).map((mes) => (
            <div
              key={`divisa-${mes.ano}-${mes.mes}`}
              className="gantt-divisa"
              style={{
                gridRow: `1 / ${fimDasLinhas}`,
                gridColumn: coluna(mes.de),
              }}
              aria-hidden="true"
            />
          ))}
          <div
            className="gantt-hoje"
            style={{
              gridRow: `3 / ${fimDasLinhas}`,
              gridColumn: coluna(gantt.hoje),
            }}
            aria-hidden="true"
          />

          {/* Cabeçalho: meses e dias */}
          {/* No canto vazio, em cima dos nomes: o filtro por pessoa */}
          <div className="gantt-canto" style={{ gridRow: '1 / 3' }}>
            {filtroPorPessoa}
            <span>Sprints e tarefas</span>
          </div>
          {gantt.meses.map((mes) => (
            <div
              key={`mes-${mes.ano}-${mes.mes}`}
              className="gantt-mes"
              style={{
                gridRow: 1,
                gridColumn: `${coluna(mes.de)} / ${coluna(mes.ate) + 1}`,
              }}
            >
              <span>
                {mes.ate - mes.de < 5
                  ? new Date(mes.ano, mes.mes, 1)
                      .toLocaleDateString('pt-BR', { month: 'short' })
                      .replace('.', '')
                  : nomeDoMes(new Date(mes.ano, mes.mes, 1))}
              </span>
            </div>
          ))}
          {dias.map((data, indice) => (
            <div
              key={`dia-${indice}`}
              className={`gantt-dia${indice === gantt.hoje ? ' hoje' : ''}`}
              style={{ gridRow: 2, gridColumn: coluna(indice) }}
            >
              {/* Bem afastado: só o número nas segundas e no dia 1 */}
              {(zoom === null ||
                zoom >= 16 ||
                indice === gantt.hoje ||
                (data.getDay() === 1 && data.getDate() !== 2) ||
                (data.getDate() === 1 && ![0, 2].includes(data.getDay()))) && (
                <span className="gantt-dia-numero">{data.getDate()}</span>
              )}
              <small>{LETRAS[data.getDay()]}</small>
            </div>
          ))}

          {linhas.map((linha, indice) => {
            const gridRow = indice + 3

            if (linha.tipo === 'sprint') {
              const { bloco } = linha
              const aberto = !fechados.has(linha.id)
              const porcento = bloco.total
                ? Math.round((bloco.feitas / bloco.total) * 100)
                : 0
              const nome =
                bloco.sprint?.nome ||
                (bloco.sprint ? 'Sprint' : 'Fora das sprints')

              return [
                <div
                  key={`nome-${linha.id}`}
                  className="gantt-nome gantt-nome-sprint"
                  style={{ gridRow }}
                >
                  <button
                    type="button"
                    className="gantt-seta"
                    aria-expanded={aberto}
                    aria-label={`${aberto ? 'Fechar' : 'Abrir'} ${nome}`}
                    onClick={() => alternar(linha.id)}
                  >
                    {aberto ? '▾' : '▸'}
                  </button>
                  {bloco.sprint?.cor && (
                    <span
                      className="gantt-cor-sprint"
                      style={{
                        '--cor-sprint': `var(--forte-${bloco.sprint.cor})`,
                      }}
                      aria-hidden="true"
                    />
                  )}
                  {bloco.sprint ? (
                    <button
                      type="button"
                      className="gantt-nome-texto"
                      title={`${nome}: ${curta(bloco.sprint.inicio)} a ${curta(bloco.sprint.fim)} (clique para mudar)`}
                      onClick={abrir('sprint', bloco.sprint)}
                    >
                      {nome}
                    </button>
                  ) : (
                    <span className="gantt-nome-texto">{nome}</span>
                  )}
                  {bloco.sprint && !soLeitura && (
                    <button
                      type="button"
                      className="gantt-mais"
                      aria-label={`Nova tarefa em ${nome}`}
                      title={`Nova tarefa em ${nome}`}
                      onClick={abrir(
                        'tarefa',
                        novaTarefa({
                          inicio: bloco.sprint.inicio,
                          prazo: `${bloco.sprint.fim}T23:59:00`,
                        }),
                      )}
                    >
                      ＋
                    </button>
                  )}
                </div>,
                bloco.sprint && (
                  <button
                    key={`resumo-${linha.id}`}
                    type="button"
                    className="gantt-resumo"
                    style={{
                      gridRow,
                      gridColumn: `${coluna(bloco.de)} / ${coluna(bloco.ate) + 1}`,
                      '--feito': `${porcento}%`,
                      ...(bloco.sprint.cor && {
                        '--cor-sprint': `var(--forte-${bloco.sprint.cor})`,
                      }),
                    }}
                    title={`${nome}: ${curta(bloco.sprint.inicio)} a ${curta(bloco.sprint.fim)} · ${bloco.feitas} de ${bloco.total} feitas`}
                    aria-label={`${nome}, ${porcento}% feito. Mudar a sprint`}
                    onClick={abrir('sprint', bloco.sprint)}
                  >
                    <span>{bloco.total ? `${porcento}%` : ''}</span>
                  </button>
                ),
                bloco.sprint && (
                  <span
                    key={`rotulo-${linha.id}`}
                    className="gantt-quem gantt-quem-sprint"
                    style={{
                      gridRow,
                      gridColumn: `${coluna(bloco.ate)} / ${coluna(bloco.ate) + 1}`,
                    }}
                    aria-hidden="true"
                  >
                    <span className="gantt-rotulo">{nome}</span>
                  </span>
                ),
              ]
            }

            if (linha.tipo === 'faixa') {
              // Se a próxima da faixa começa logo depois, as iniciais vão
              // para dentro do fim da barra (senão ficariam em cima dela)
              const pecas = linha.tarefas.map((tarefa, posicao) =>
                pecasDaTarefa(
                  tarefa,
                  gridRow,
                  true,
                  linha.tarefas[posicao + 1]?.de <= tarefa.ate + 1,
                ),
              )

              if (pecas.length === 1) return pecas[0]

              // Várias subtarefas na mesma linha: os nomes lado a lado
              return [
                <div
                  key={`nome-${linha.id}`}
                  className="gantt-nome gantt-nome-tarefa gantt-nome-sub gantt-nome-faixa"
                  style={{ gridRow }}
                >
                  <span className="gantt-sub-marca" aria-hidden="true" />
                  {linha.tarefas.map(({ cartao }) => (
                    <button
                      key={cartao.id}
                      type="button"
                      className="gantt-faixa-item"
                      title={cartao.titulo}
                      onClick={abrir('tarefa', cartao)}
                    >
                      <QuemFaz quem={quemFaz(cartao, grupo.membros)} />
                      <span className="gantt-nome-texto">{cartao.titulo}</span>
                    </button>
                  ))}
                </div>,
                ...pecas.flatMap((peca) => peca.slice(1)),
              ]
            }

            return pecasDaTarefa(linha.tarefa, gridRow, false)
          })}

          {soLeitura ? (
            <p
              className="gantt-so-leitura"
              title="No celular o cronograma é só para ver: edite pelo computador"
              style={{ gridRow: fimDasLinhas }}
            >
              🔒 Só leitura
            </p>
          ) : (
            <div
              className="gantt-adicionar"
              style={{ gridRow: fimDasLinhas }}
              role="group"
              aria-label="Adicionar"
            >
              <button
                type="button"
                title="Nova tarefa (vai para o A fazer do Quadro)"
                aria-label="Nova tarefa"
                onClick={abrir('tarefa', novaTarefa())}
              >
                <span className="gantt-icone-tarefa" aria-hidden="true" />
                <span className="gantt-adicionar-texto">Tarefa</span>
              </button>
              <button
                type="button"
                title="Novo marco: só a data de entrega"
                aria-label="Novo marco"
                onClick={abrir('tarefa', novaTarefa({ marco: true }))}
              >
                <span className="gantt-icone-marco" aria-hidden="true" />
                <span className="gantt-adicionar-texto">Marco</span>
              </button>
              <button
                type="button"
                title="Nova sprint"
                onClick={abrir('sprint', {
                  id: null,
                  ...proximaSprint(sprints),
                  cor: corDaProximaSprint(sprints),
                })}
              >
                <span className="gantt-icone-sprint" aria-hidden="true" />
                <span className="gantt-adicionar-texto">Sprint</span>
              </button>
            </div>
          )}

          {linhas.length === 0 && (
            <p
              className="comu-nota gantt-vazio"
              style={{ gridRow: 3, gridColumn: `1 / ${gantt.dias + 2}` }}
            >
              {filtro
                ? 'Nenhuma tarefa com prazo para essa pessoa.'
                : 'Crie as sprints e as tarefas aqui embaixo (ou ponha prazos nas tarefas do Quadro): cada tarefa aparece dentro da sprint do prazo.'}
            </p>
          )}
        </div>
      </div>

      <LegendaDeQuemFaz />

      <p className="comu-nota">
        Cada tarefa vai do início dela até o prazo; sem início, começa junto com
        a sprint (◆ = só a data de entrega).{' '}
        {soLeitura
          ? 'Toque numa tarefa ou sprint para ver os detalhes. No celular o cronograma é só para consulta: para criar ou mudar datas, use o computador.'
          : 'Clique numa tarefa para mudar as datas, ou numa sprint para mudar o tamanho dela. Arraste a barra pelo meio para mudar tudo de lugar, ou pelas pontas para mudar o começo ou o fim. Para ligar uma tarefa a outra, passe o mouse na barra e arraste a bolinha da ponta até a outra; um clique na bolinha mostra as dependências, para tirar. Tarefas criadas aqui entram no A fazer do Quadro.'}
        {gantt.semData > 0 &&
          ` ${gantt.semData} ${gantt.semData === 1 ? 'tarefa sem prazo não aparece' : 'tarefas sem prazo não aparecem'}.`}
      </p>

      {janelaAberta}
    </div>
  )

  // Na tela cheia, sai do layout da página (por cima de tudo, até do menu)
  return telaCheia ? createPortal(cronograma, document.body) : cronograma
}

const MESES_DO_CALENDARIO = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

/**
 * O Gantt em calendário (para quem se acha melhor assim): o mês em semanas,
 * cada tarefa numa faixa do começo ao prazo, na cor de quem faz; ◆ é marco.
 * Clicar numa faixa abre a tarefa, como no cronograma.
 */
function CalendarioDoGantt({ tarefas, membros, filtro, semData, aoAbrir }) {
  const hoje = new Date()
  const [mostrado, setMostrado] = useState({
    ano: hoje.getFullYear(),
    mes: hoje.getMonth(),
  })
  const semanas = semanasDoMes(mostrado.ano, mostrado.mes, tarefas)
  const chaveDeHoje = textoDoDia(hoje)
  const noMesDeHoje =
    mostrado.ano === hoje.getFullYear() && mostrado.mes === hoje.getMonth()

  function andar(passo) {
    setMostrado(({ ano, mes }) => {
      const data = new Date(ano, mes + passo, 1)

      return { ano: data.getFullYear(), mes: data.getMonth() }
    })
  }

  return (
    <div className="gantt-cal">
      <div className="gantt-cal-barra">
        {filtro}
        <div className="gantt-cal-navegacao">
          {!noMesDeHoje && (
            <button
              type="button"
              className="gantt-cal-hoje"
              onClick={() =>
                setMostrado({ ano: hoje.getFullYear(), mes: hoje.getMonth() })
              }
            >
              Hoje
            </button>
          )}
          <button
            type="button"
            aria-label="Mês anterior"
            onClick={() => andar(-1)}
          >
            ‹
          </button>
          <h3 aria-live="polite">
            {MESES_DO_CALENDARIO[mostrado.mes]} <span>{mostrado.ano}</span>
          </h3>
          <button
            type="button"
            aria-label="Próximo mês"
            onClick={() => andar(1)}
          >
            ›
          </button>
        </div>
      </div>

      <div className="gantt-cal-dias-da-semana" aria-hidden="true">
        {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((nome) => (
          <span key={nome}>{nome}</span>
        ))}
      </div>

      {semanas.map((semana) => (
        <div
          key={textoDoDia(semana.dias[0])}
          className="gantt-cal-semana"
          style={{ '--linhas': Math.max(semana.linhas, 2) }}
        >
          {semana.dias.map((dia, indice) => {
            const chave = textoDoDia(dia)
            const classes = ['gantt-cal-dia']

            if (dia.getMonth() !== mostrado.mes) classes.push('fora')
            if (chave === chaveDeHoje) classes.push('hoje')
            if ([0, 6].includes(dia.getDay())) classes.push('fds')

            return (
              <div
                key={chave}
                className={classes.join(' ')}
                style={{ gridColumn: indice + 1 }}
              >
                <span className="gantt-cal-numero">{dia.getDate()}</span>
              </div>
            )
          })}
          {semana.faixas.map(
            ({ tarefa, coluna, largura, linha, comeca, termina }) => {
              const { cartao } = tarefa
              const quem = quemFaz(cartao, membros)
              const cor = quem.membros[0]?.cor
              const datas = tarefa.marco
                ? curta(textoDoDia(tarefa.ate))
                : `${curta(textoDoDia(tarefa.de))} a ${curta(textoDoDia(tarefa.ate))}`

              return (
                <button
                  key={`${cartao.id}-${coluna}`}
                  type="button"
                  className={`gantt-cal-faixa${cor ? ` materia-cor-${cor}` : ' sem-cor'}${
                    comeca ? ' comeca' : ''
                  }${termina ? ' termina' : ''}${
                    cartao.coluna === 'feito' ? ' feita' : ''
                  }${tarefa.marco ? ' marco' : ''}`}
                  style={{
                    gridRow: linha + 2,
                    gridColumn: `${coluna + 1} / span ${largura}`,
                  }}
                  title={`${cartao.titulo} · ${datas}${
                    quem.membros.length
                      ? ` · ${quem.membros.map((membro) => membro.nome).join(', ')}`
                      : ''
                  }`}
                  onClick={(evento) => aoAbrir(cartao)(evento)}
                >
                  {tarefa.marco && <span aria-hidden="true">◆ </span>}
                  {/* O nome vai onde a faixa começa (ou no começo da semana) */}
                  <span className="gantt-cal-faixa-nome">{cartao.titulo}</span>
                </button>
              )
            },
          )}
        </div>
      ))}

      <p className="comu-nota">
        Cada faixa vai do começo da tarefa até o prazo, na cor de quem faz (◆ =
        só a data de entrega). Clique numa faixa para ver ou mudar a tarefa;
        para mudar as datas arrastando, use o Cronograma.
        {semData > 0 &&
          ` ${semData} ${semData === 1 ? 'tarefa sem prazo não aparece' : 'tarefas sem prazo não aparecem'}.`}
      </p>
    </div>
  )
}

/** Criar ou mudar uma sprint: nome, começo e fim (do tamanho que quiser). */
/** No celular: os detalhes da tarefa ou da sprint, sem editar. */
function VerNoGantt({ tipo, item, membroDe, todas, aoFechar }) {
  const sprint = tipo === 'ver-sprint'
  const quem = (item.responsaveis ?? [])
    .map((id) => membroDe(id)?.nome)
    .filter(Boolean)
  const depende = (item.depende ?? [])
    .map((id) => todas.find((outra) => outra.id === id)?.titulo)
    .filter(Boolean)
  const linhas = sprint
    ? [['Período', `${curta(item.inicio)} a ${curta(item.fim)}`]]
    : [
        [
          item.marco ? 'Entrega' : 'Datas',
          item.marco || !item.inicio
            ? curta(item.prazo)
            : `${curta(item.inicio)} a ${curta(item.prazo)}`,
        ],
        ['Quem faz', quem.length ? quem.join(', ') : 'Ninguém ainda'],
        ...(depende.length ? [['Depende de', depende.join(', ')]] : []),
        ...(item.descricao ? [['Descrição', item.descricao]] : []),
      ]

  return (
    <div className="comu-form gantt-ver">
      <h3>{(sprint ? item.nome : item.titulo) || 'Sem nome'}</h3>
      <dl>
        {linhas.map(([rotulo, valor]) => (
          <div key={rotulo}>
            <dt>{rotulo}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      <p className="comu-nota">Para mudar, use o computador.</p>
      <div className="comu-form-botoes">
        <button type="button" className="comu-botao" onClick={aoFechar}>
          Fechar
        </button>
      </div>
    </div>
  )
}

/** A cor sugerida para a sprint nova: a próxima da lista que não é a da última. */
function corDaProximaSprint(sprints) {
  const usadas = sprints.map((sprint) => sprint.cor).filter(Boolean)
  const livre = CORES_DOS_MEMBROS.find((cor) => !usadas.includes(cor))

  return livre ?? CORES_DOS_MEMBROS[sprints.length % CORES_DOS_MEMBROS.length]
}

function EditarSprint({ sprint, aoSalvar, aoCancelar, aoApagar }) {
  const [nome, setNome] = useState(sprint.nome)
  const [cor, setCor] = useState(sprint.cor ?? '')
  const [inicio, setInicio] = useState(sprint.inicio)
  const [fim, setFim] = useState(sprint.fim)
  const valida = nome.trim() && inicio && fim && fim >= inicio
  const duracao = (semanas) => {
    const de = diaDe(inicio)

    if (de) setFim(textoDoDia(somarDias(de, semanas * 7 - 1)))
  }

  return (
    <form
      className="comu-form"
      onSubmit={(evento) => {
        evento.preventDefault()
        if (!valida) return
        aoSalvar({
          id: sprint.id,
          nome: nome.trim(),
          inicio,
          fim,
          cor: cor || undefined,
        })
      }}
    >
      <h2>{sprint.id ? 'Mudar sprint' : 'Nova sprint'}</h2>
      <label>
        Nome
        <input
          type="text"
          value={nome}
          maxLength={40}
          autoFocus
          onChange={(evento) => setNome(evento.target.value)}
        />
      </label>
      <div className="gantt-datas">
        <label>
          Começa
          <input
            type="date"
            value={inicio}
            onChange={(evento) => setInicio(evento.target.value)}
          />
        </label>
        <label>
          Termina
          <input
            type="date"
            value={fim}
            min={inicio}
            onChange={(evento) => setFim(evento.target.value)}
          />
        </label>
      </div>
      <div className="gantt-duracoes" role="group" aria-label="Duração">
        {[1, 2, 3, 4].map((semanas) => (
          <button key={semanas} type="button" onClick={() => duracao(semanas)}>
            {semanas} {semanas === 1 ? 'semana' : 'semanas'}
          </button>
        ))}
      </div>
      <fieldset className="gantt-cores-sprint">
        <legend>Cor das tarefas desta sprint</legend>
        {CORES_DOS_MEMBROS.map((opcao) => (
          <label
            key={opcao}
            style={{ '--cor-amostra': `var(--forte-${opcao})` }}
            title={opcao}
          >
            <input
              type="radio"
              name="cor-da-sprint"
              value={opcao}
              checked={cor === opcao}
              onChange={() => setCor(opcao)}
              aria-label={opcao}
            />
          </label>
        ))}
      </fieldset>
      {inicio && fim && fim < inicio && (
        <p className="comu-nota comu-erro" role="alert">
          O fim tem que ser depois do começo.
        </p>
      )}
      <div className="comu-form-botoes">
        {aoApagar && (
          <button
            type="button"
            className="comu-link comu-perigo comu-secao-apagar"
            onClick={aoApagar}
          >
            Apagar sprint
          </button>
        )}
        <button type="button" className="comu-botao" onClick={aoCancelar}>
          Cancelar
        </button>
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={!valida}
        >
          Salvar
        </button>
      </div>
    </form>
  )
}

/**
 * Criar ou mudar uma tarefa pelo Gantt: o que é, quem faz, as datas (ou só
 * a entrega, num marco) e de quais outras ela depende. Tarefa nova entra no
 * A fazer do Quadro.
 */
export function TarefaDoGantt({
  cartao,
  membros,
  outras,
  principais = [],
  // Para mostrar quanto cada um já tem ao escolher quem faz
  cartoes = [],
  sprints = [],
  prazoObrigatorio = true,
  // No Quadro as dependências não aparecem (ficam só no Gantt)
  comDependencias = true,
  aoSalvar,
  aoCancelar,
  aoApagar,
}) {
  const [titulo, setTitulo] = useState(cartao.titulo ?? '')
  const [responsaveis, setResponsaveis] = useState(cartao.responsaveis ?? [])
  const [marco, setMarco] = useState(Boolean(cartao.marco))
  const [inicio, setInicio] = useState(cartao.inicio ?? '')
  const [prazo, setPrazo] = useState((cartao.prazo ?? '').slice(0, 10))
  const [depende, setDepende] = useState(cartao.depende ?? [])
  const [descricao, setDescricao] = useState(cartao.descricao ?? '')
  const [pai, setPai] = useState(
    principais.some((outra) => outra.id === cartao.pai) ? cartao.pai : '',
  )
  const nova = !cartao.id
  const invalida = !marco && inicio && prazo && inicio > prazo
  // Subtarefa: as datas ficam dentro do período da principal
  const periodo = pai
    ? periodoDaPrincipal(principais.find((outra) => outra.id === pai))
    : null
  const foraDoPeriodo = Boolean(
    periodo &&
    ((prazo && (prazo > periodo.ate || prazo < periodo.de)) ||
      (!marco && inicio && inicio < periodo.de)),
  )
  const podeSalvar =
    titulo.trim() &&
    (prazo || (!prazoObrigatorio && !marco)) &&
    !invalida &&
    !foraDoPeriodo
  return (
    <form
      className="comu-form"
      onSubmit={(evento) => {
        evento.preventDefault()
        if (!podeSalvar) return
        aoSalvar({
          titulo: titulo.trim(),
          responsaveis,
          marco,
          inicio: marco ? '' : inicio,
          prazo: prazo
            ? `${prazo}T${(cartao.prazo ?? '').slice(11) || '23:59:00'}`
            : '',
          depende: depende.filter((id) =>
            outras.some((outra) => outra.id === id),
          ),
          pai: pai || undefined,
          descricao: descricao.trim() || undefined,
        })
      }}
    >
      <div className="gantt-form-topo">
        <h2>
          {pai
            ? nova
              ? 'Nova subtarefa'
              : 'Subtarefa'
            : nova
              ? marco
                ? 'Novo marco'
                : 'Nova tarefa'
              : marco
                ? 'Marco'
                : 'Tarefa'}
        </h2>
        {/* Tarefa (com começo e prazo) ou marco (só a data, ◆) */}
        <div className="gantt-tipo" role="radiogroup" aria-label="Tipo">
          <button
            type="button"
            role="radio"
            aria-checked={!marco}
            onClick={() => setMarco(false)}
          >
            Tarefa
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={marco}
            title="Só a data de entrega"
            onClick={() => setMarco(true)}
          >
            <span aria-hidden="true">◆</span> Marco
          </button>
        </div>
      </div>

      <label>
        Nome
        <input
          type="text"
          value={titulo}
          maxLength={120}
          autoFocus={nova}
          placeholder={
            marco ? 'Ex.: entrega do relatório' : 'Ex.: fazer os slides'
          }
          onChange={(evento) => setTitulo(evento.target.value)}
        />
      </label>

      <section className="gantt-bloco" aria-label="Quando">
        <h3>Quando</h3>
        <div className={`gantt-datas${marco ? ' so-uma' : ''}`}>
          {!marco && (
            <label>
              Começa
              <input
                type="date"
                value={inicio}
                min={periodo?.de}
                max={prazo || periodo?.ate || undefined}
                onChange={(evento) => setInicio(evento.target.value)}
              />
            </label>
          )}
          <label>
            {marco ? 'Data' : prazoObrigatorio ? 'Prazo' : 'Prazo (opcional)'}
            <input
              type="date"
              value={prazo}
              min={periodo?.de}
              max={periodo?.ate}
              onChange={(evento) => setPrazo(evento.target.value)}
            />
          </label>
        </div>
        {periodo && (
          <p className={`comu-nota${foraDoPeriodo ? ' comu-erro' : ''}`}>
            {foraDoPeriodo
              ? 'Fora do período da tarefa principal: '
              : 'Dentro do período da tarefa principal: '}
            {curta(periodo.de)} a {curta(periodo.ate)}.
            {foraDoPeriodo && (
              <>
                {' '}
                <button
                  type="button"
                  className="comu-link"
                  onClick={() => {
                    const ajustada = encaixarNoPeriodo(
                      {
                        inicio: marco ? '' : inicio,
                        prazo: `${prazo || periodo.ate}T23:59:00`,
                      },
                      periodo,
                    )

                    setInicio(marco ? '' : ajustada.inicio)
                    setPrazo(ajustada.prazo.slice(0, 10))
                  }}
                >
                  Encaixar
                </button>
              </>
            )}
          </p>
        )}
        {invalida && (
          <p className="comu-nota comu-erro" role="alert">
            O começo tem que ser antes do prazo.
          </p>
        )}
      </section>

      <section className="gantt-bloco" aria-label="Quem faz">
        <EscolherQuemFaz
          membros={membros}
          responsaveis={responsaveis}
          aoMudar={setResponsaveis}
          cartoes={cartoes}
          periodo={sprintDoPrazo(sprints, prazo)}
          ignorar={cartao.id}
        />
      </section>

      {(principais.length > 0 || (comDependencias && !nova)) && (
        <section className="gantt-bloco" aria-label="No cronograma">
          <h3>No cronograma</h3>
          {principais.length > 0 && (
            <label>
              Parte de
              <select
                value={pai}
                onChange={(evento) => setPai(evento.target.value)}
              >
                <option value="">Nenhuma (é uma tarefa principal)</option>
                {principais.map((outra) => (
                  <option key={outra.id} value={outra.id}>
                    {outra.titulo}
                  </option>
                ))}
              </select>
            </label>
          )}
          {comDependencias && !nova && (
            <div className="gantt-depende">
              <p className="gantt-depende-titulo">Depende de</p>
              {depende.some((id) => outras.some((outra) => outra.id === id)) ? (
                <div className="gantt-depende-opcoes">
                  {outras
                    .filter((outra) => depende.includes(outra.id))
                    .map((outra) => (
                      <button
                        key={outra.id}
                        type="button"
                        className="gantt-depende-item"
                        aria-label={`Tirar: ${outra.titulo}`}
                        title="Tirar a dependência"
                        onClick={() =>
                          setDepende((atuais) =>
                            atuais.filter((id) => id !== outra.id),
                          )
                        }
                      >
                        <span>{outra.titulo}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    ))}
                </div>
              ) : null}
              <p className="comu-nota">
                Para ligar, passe o mouse na barra no Gantt e arraste a bolinha
                da ponta até a outra tarefa.
              </p>
            </div>
          )}
        </section>
      )}

      <label>
        Descrição
        <textarea
          className="comu-descricao"
          value={descricao}
          maxLength={2000}
          rows={descricao ? 5 : 3}
          placeholder="O que é para fazer, como saber que ficou pronto, links…"
          onChange={(evento) => setDescricao(evento.target.value)}
        />
      </label>
      <div className="comu-form-botoes">
        {aoApagar && (
          <button
            type="button"
            className="comu-link comu-perigo comu-secao-apagar"
            onClick={aoApagar}
          >
            Apagar
          </button>
        )}
        <button type="button" className="comu-botao" onClick={aoCancelar}>
          Cancelar
        </button>
        <button
          type="submit"
          className="comu-botao comu-botao-forte"
          disabled={!podeSalvar}
        >
          {nova ? 'Adicionar' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}

/**
 * As setas de dependência, desenhadas por cima das barras: saem do fim da
 * tarefa que vem antes e entram no começo da que depende dela (vermelhas
 * quando ela começa antes da outra acabar).
 */
/** Um caminho que passa pelos pontos, com as curvas arredondadas. */
function caminhoArredondado(pontos, raio = 5) {
  let d = `M${pontos[0][0]},${pontos[0][1]}`

  for (let indice = 1; indice < pontos.length - 1; indice += 1) {
    const [x0, y0] = pontos[indice - 1]
    const [x1, y1] = pontos[indice]
    const [x2, y2] = pontos[indice + 1]
    const antes = Math.hypot(x1 - x0, y1 - y0)
    const depois = Math.hypot(x2 - x1, y2 - y1)
    const r = Math.min(raio, antes / 2, depois / 2)

    if (!r) {
      d += ` L${x1},${y1}`
      continue
    }

    const entra = [x1 - ((x1 - x0) / antes) * r, y1 - ((y1 - y0) / antes) * r]
    const sai = [x1 + ((x2 - x1) / depois) * r, y1 + ((y2 - y1) / depois) * r]

    d += ` L${entra[0]},${entra[1]} Q${x1},${y1} ${sai[0]},${sai[1]}`
  }

  const [xf, yf] = pontos.at(-1)

  return `${d} L${xf},${yf}`
}

/**
 * O caixa da barra dentro do quadro, sem contar transformações (o "pulinho"
 * do hover, o losango girado do marco): as setas não tremem.
 */
function caixaDaBarra(quadro, id) {
  let elemento = quadro.querySelector(`[data-barra="${CSS.escape(id)}"]`)

  if (!elemento) return null

  const caixa = {
    left: 0,
    top: 0,
    width: elemento.offsetWidth,
    height: elemento.offsetHeight,
  }

  while (elemento && elemento !== quadro) {
    caixa.left += elemento.offsetLeft
    caixa.top += elemento.offsetTop
    elemento = elemento.offsetParent
  }
  if (elemento !== quadro) return null

  return { ...caixa, right: caixa.left + caixa.width }
}

/**
 * A janelinha das dependências de uma tarefa (clique na bolinha da ponta):
 * o que vem antes e o que vem depois, cada um com o × para tirar, e um
 * "Adicionar" para ligar sem arrastar.
 */
function JanelaDeDependencias({
  id,
  x,
  y,
  tarefas,
  membros,
  aoLigar,
  aoDesligar,
  aoFechar,
}) {
  const tarefa = tarefas.find((outra) => outra.id === id)

  if (!tarefa) return null

  const antes = tarefas.filter((outra) =>
    (tarefa.depende ?? []).includes(outra.id),
  )
  const depois = tarefas.filter((outra) => (outra.depende ?? []).includes(id))
  const quemVemDepois = dependentesDe(id, tarefas)
  const quemVemAntes = antecessoresDe(id, tarefas)
  // Para adicionar: nem ela, nem as já ligadas, nem o que fecharia um ciclo
  const podemVirAntes = tarefas.filter(
    (outra) =>
      outra.id !== id && !antes.includes(outra) && !quemVemDepois.has(outra.id),
  )
  const podemVirDepois = tarefas.filter(
    (outra) =>
      outra.id !== id && !depois.includes(outra) && !quemVemAntes.has(outra.id),
  )
  const largura = 300
  const esquerda = Math.max(
    12,
    Math.min(x - largura / 2, window.innerWidth - largura - 12),
  )
  const topo = Math.max(12, Math.min(y, window.innerHeight - 360))

  const grupoDe = (titulo, lista, aoTirar, opcoes, aoAdicionar) => (
    <section className="gantt-deps-grupo">
      <h4>{titulo}</h4>
      {lista.length ? (
        <ul>
          {lista.map((outra) => (
            <li key={outra.id}>
              <QuemFaz quem={quemFaz(outra, membros)} />
              <span className="gantt-deps-titulo">{outra.titulo}</span>
              <button
                type="button"
                className="gantt-deps-tirar"
                aria-label={`Tirar “${outra.titulo}”`}
                title="Tirar"
                onClick={() => aoTirar(outra.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="gantt-deps-vazio">Nenhuma.</p>
      )}
      {opcoes.length > 0 && (
        <select
          className="gantt-deps-adicionar"
          value=""
          aria-label={`Adicionar: ${titulo.toLowerCase()}`}
          onChange={(evento) => {
            if (evento.target.value) aoAdicionar(evento.target.value)
          }}
        >
          <option value="">＋ Adicionar</option>
          {opcoes.map((outra) => (
            <option key={outra.id} value={outra.id}>
              {outra.titulo}
            </option>
          ))}
        </select>
      )}
    </section>
  )

  return (
    <div
      className="gantt-deps"
      role="dialog"
      aria-label={`Dependências de ${tarefa.titulo}`}
      style={{ left: esquerda, top: topo, width: largura }}
    >
      <div className="gantt-deps-topo">
        <div>
          <strong>Dependências</strong>
          <span>{tarefa.titulo}</span>
        </div>
        <button
          type="button"
          className="gantt-deps-tirar"
          aria-label="Fechar"
          onClick={aoFechar}
        >
          ×
        </button>
      </div>
      {grupoDe(
        'Vem antes',
        antes,
        (outro) => aoDesligar(outro, id),
        podemVirAntes,
        (outro) => aoLigar(outro, id, { desfazer: false }),
      )}
      {grupoDe(
        'Vem depois',
        depois,
        (outro) => aoDesligar(id, outro),
        podemVirDepois,
        (outro) => aoLigar(id, outro, { desfazer: false }),
      )}
    </div>
  )
}

/**
 * Setas de dependência: saem do fim da tarefa de que a outra depende e
 * entram no começo dela. Se não há espaço entre as duas, a seta contorna
 * pelo vão entre as linhas.
 */
function SetasDeDependencia({ quadro, setas, posicoes }) {
  const camada = useRef(null)
  const chave = JSON.stringify(setas)

  // Desenha direto no SVG (as posições só existem depois do layout) e
  // redesenha quando o quadro muda de tamanho ou uma barra muda de lugar
  useLayoutEffect(() => {
    // O quadro é o pai do SVG: o ref do quadro ainda não existe quando o
    // Gantt acaba de aparecer (o efeito do filho roda antes), e aí as setas
    // só surgiam depois de mexer em alguma barra
    const grupoDasSetas = camada.current
    const elemento =
      grupoDasSetas?.ownerSVGElement?.parentElement ?? quadro.current

    if (!elemento || !grupoDasSetas) return undefined

    function desenhar() {
      // As setas não entram na coluna dos nomes
      const primeiroDia = elemento.querySelector('.gantt-dia')
      const limite =
        primeiroDia?.offsetParent === elemento ? primeiroDia.offsetLeft + 3 : 0
      const caminhos = JSON.parse(chave).flatMap((seta) => {
        const de = caixaDaBarra(elemento, seta.de)
        const para = caixaDaBarra(elemento, seta.para)

        if (!de || !para) return []

        const x1 = de.right
        const y1 = de.top + de.height / 2
        const x2 = para.left - 1
        const y2 = para.top + para.height / 2
        const desce = y2 >= y1 ? 1 : -1
        const pontos =
          x2 - x1 >= 18
            ? // Com espaço: sai, desce (ou sobe) e entra
              [
                [x1, y1],
                [x1 + 9, y1],
                [x1 + 9, y2],
                [x2, y2],
              ]
            : // Sem espaço: sai, vai até o vão antes da linha de destino,
              // volta para antes do começo dela e entra
              (() => {
                const vao = y2 - desce * (para.height / 2 + 5)
                const volta = Math.max(x2 - 10, limite)

                return [
                  [x1, y1],
                  [x1 + 9, y1],
                  [x1 + 9, vao],
                  [volta, vao],
                  [volta, y2],
                  [x2, y2],
                ]
              })()
        const caminho = document.createElementNS(
          'http://www.w3.org/2000/svg',
          'path',
        )

        caminho.setAttribute('d', caminhoArredondado(pontos))
        caminho.setAttribute(
          'marker-end',
          `url(#gantt-ponta${seta.conflito ? '-alerta' : ''})`,
        )
        if (seta.conflito) caminho.setAttribute('class', 'conflito')

        return [caminho]
      })

      grupoDasSetas.replaceChildren(...caminhos)
    }

    desenhar()
    if (typeof ResizeObserver === 'undefined') return undefined

    const observador = new ResizeObserver(desenhar)

    observador.observe(elemento)

    return () => observador.disconnect()
  }, [chave, posicoes, quadro])

  return (
    <svg className="gantt-setas" aria-hidden="true">
      <defs>
        <marker
          id="gantt-ponta"
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="8"
          markerHeight="8"
          orient="auto"
        >
          {/* Ponta aberta, em "›" */}
          <path d="M3,1.5 L8.5,5 L3,8.5" />
        </marker>
        <marker
          id="gantt-ponta-alerta"
          className="alerta"
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="8"
          markerHeight="8"
          orient="auto"
        >
          {/* Ponta aberta, em "›" */}
          <path d="M3,1.5 L8.5,5 L3,8.5" />
        </marker>
      </defs>
      <g ref={camada} />
    </svg>
  )
}

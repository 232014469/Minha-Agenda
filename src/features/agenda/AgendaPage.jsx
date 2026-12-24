import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { Link, useLocation } from 'react-router'
import JanelaNaPagina from '../../shared/components/JanelaNaPagina'
import { feriadoDe } from '../estudo/feriados'
import { TIPOS } from '../../dados/armazenamento'
import { useDados } from '../../dados/useDados'
import {
  agruparPorDia,
  chaveDoDia,
  descreverSemana,
  diasDaSemana,
  ehAtrasada,
  ehNaoRealizada,
  ehConcluida,
  balancoDoDia,
  entregasAbertas,
  MUITAS_ENTREGAS,
  formatarHora,
  formatarPrazoDdMm,
  inicioDaSemana,
  montarSemanas,
  nomeDoMes,
  rotuloDoStatus,
} from './agendaUtils'
import '../../shared/cores.css'
import './AgendaPage.css'
import SeloAvaliativa from '../../shared/components/SeloAvaliativa'
import GradeDaSemana from '../grade/GradeDaSemana'
import GraficoDeEntregas from './GraficoDeEntregas'
import { useRevisoes } from '../revisao/useRevisoes'
import { useCompromissosDosGrupos } from '../comunidade/agendaDosGrupos'
import { formatarMinutos } from '../revisao/revisao'
import RostoDoBalanco from '../../shared/components/RostoDoBalanco'

const DIAS_DA_SEMANA = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM']
/** Quantas etiquetas cabem num dia do mês antes do "+2 outras". */
const CHIPS_POR_DIA = 3

/** O "!" do dia cheio de entregas (no calendário e na semana). */
const BALANCO = {
  tudo: {
    texto: (total) =>
      total === 1 ? 'Entregue!' : `Tudo entregue (${total} de ${total})!`,
  },
  faltou: {
    texto: (total, feitas) => `Faltou entregar ${total - feitas} de ${total}`,
  },
  bravo: {
    texto: (total, feitas) =>
      `Entregou só ${feitas} de ${total}: menos da metade`,
  },
}

/**
 * O sinal no canto do dia: como foi (✓, triste ou bravo) nos dias que já
 * passaram; o "!" de muitas entregas nos que ainda vêm.
 */
/** O nome do feriado (nacional) no dia, numa faixinha; facultativo, mais leve. */
function NomeDoFeriado({ feriado }) {
  if (!feriado) return null

  return (
    <span
      className={`agenda-feriado${feriado.facultativo ? ' facultativo' : ''}`}
      title={
        feriado.facultativo
          ? `${feriado.nome} (ponto facultativo)`
          : `Feriado: ${feriado.nome}`
      }
    >
      {feriado.nome}
    </span>
  )
}

function SinalDoDia({ itens, dosGrupos, chave, chaveDeHoje }) {
  const balanco = balancoDoDia(itens, dosGrupos, chave, chaveDeHoje)

  if (balanco) {
    const total = itens.length + dosGrupos.length
    const feitas = itens.filter((item) => ehConcluida(item.status)).length
    const texto = BALANCO[balanco].texto(total, feitas)

    return (
      <span
        className={`agenda-dia-balanco ${balanco}`}
        role="img"
        aria-label={texto}
        title={texto}
      >
        <RostoDoBalanco tipo={balanco} />
      </span>
    )
  }

  if (chave < chaveDeHoje) return null

  return <AtencaoDoDia quantas={entregasAbertas(itens, dosGrupos)} />
}

function AtencaoDoDia({ quantas }) {
  if (quantas < MUITAS_ENTREGAS) return null

  return (
    <span
      className="agenda-dia-atencao"
      role="img"
      aria-label={`Atenção: ${quantas} entregas neste dia`}
      title={`${quantas} entregas neste dia: comece antes!`}
    >
      !
    </span>
  )
}
const DIAS_POR_EXTENSO = [
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
  'Domingo',
]

function descreverStatus(item) {
  if (ehConcluida(item.status)) return 'concluída'
  if (ehNaoRealizada(item.status)) return 'não realizada'
  if (ehAtrasada(item)) return 'atrasada'

  return 'a fazer'
}

// No mês, cada atividade é uma etiqueta com o título, na cor da matéria
function Chip({ item, cor }) {
  const classes = ['agenda-chip', `agenda-chip-${cor}`, `materia-cor-${cor}`]

  if (ehConcluida(item.status) || ehNaoRealizada(item.status)) {
    classes.push('agenda-chip-concluida')
  }
  if (ehAtrasada(item)) classes.push('agenda-chip-atrasada')

  return (
    <li
      className={classes.join(' ')}
      title={`${item.titulo} · ${item.tipo || 'Atividade'} · ${item.disciplina ?? ''}`}
    >
      <span className="agenda-chip-tipo" aria-hidden="true">
        <SeloAvaliativa tarefa={item} />
        {item.titulo || item.tipo || 'Atividade'}
      </span>
      <span className="agenda-so-leitor">
        {item.titulo}, {item.disciplina}, {descreverStatus(item)}
      </span>
    </li>
  )
}

// Revisão planejada (ver features/revisao): etiqueta tracejada, na cor da
// matéria da prova; feita, fica riscada
function ChipDeRevisao({ sessao, feita }) {
  const cor = sessao.materia?.cor ?? 'lilas'

  return (
    <li
      className={`agenda-revisao materia-cor-${cor}${feita ? ' feita' : ''}`}
      title={`Revisar ${sessao.prova.titulo} (${sessao.materia?.nome ?? ''}) · ${formatarMinutos(sessao.minutos)}`}
    >
      <span aria-hidden="true">📖 </span>
      {sessao.prova.titulo} · {formatarMinutos(sessao.minutos)}
    </li>
  )
}

// Prazo (ou tarefa minha) de um grupo da Comunidade
function ChipDeGrupo({ item }) {
  return (
    <li
      className={`agenda-grupo${item.cor ? ` agenda-grupo-cor materia-cor-${item.cor}` : ''}`}
      title={`${item.titulo} · grupo ${item.grupo}${item.tipo === 'tarefa' ? ' (sua tarefa)' : ''}`}
    >
      <span aria-hidden="true">👥 </span>
      {item.titulo}
    </li>
  )
}

function Calendario({
  ano,
  mes,
  porDia,
  grupos,
  revisoes,
  corDe,
  hoje,
  aoAbrirDia,
}) {
  const semanas = montarSemanas(ano, mes)
  const chaveDeHoje = chaveDoDia(hoje)

  return (
    <table className="agenda-tabela">
      <caption className="agenda-so-leitor">
        Calendário de {nomeDoMes(ano, mes)}
      </caption>
      <thead>
        <tr>
          {DIAS_DA_SEMANA.map((dia) => (
            <th key={dia} scope="col">
              {dia}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {semanas.map((semana) => (
          <tr key={semana[0].chave}>
            {semana.map((dia) => {
              // As atividades de outro mês aparecem só no calendário do mês delas.
              const itens = dia.foraDoMes ? [] : (porDia.get(dia.chave) ?? [])
              const revisoesDoDia = dia.foraDoMes
                ? []
                : (revisoes?.porDia.get(dia.chave) ?? [])
              const dosGrupos = dia.foraDoMes
                ? []
                : (grupos?.get(dia.chave) ?? [])
              // Tudo numa lista só, até CHIPS_POR_DIA etiquetas (de uma linha
              // cada): o dia nunca cresce; o resto aparece ao abrir o dia
              const etiquetas = [
                ...itens.map((item) => (
                  <Chip
                    key={item.id}
                    item={item}
                    cor={corDe(item.disciplina)}
                  />
                )),
                ...dosGrupos.map((item) => (
                  <ChipDeGrupo key={item.id} item={item} />
                )),
                ...revisoesDoDia.map((sessao) => (
                  <ChipDeRevisao
                    key={sessao.id}
                    sessao={sessao}
                    feita={revisoes.feita(sessao)}
                  />
                )),
              ]
              const total = etiquetas.length
              const entregas = entregasAbertas(itens, dosGrupos)
              const classes = ['agenda-dia']

              if (entregas >= MUITAS_ENTREGAS && dia.chave >= chaveDeHoje) {
                classes.push('agenda-dia-cheio')
              }

              if (dia.foraDoMes) classes.push('agenda-dia-fora')
              if (dia.chave === chaveDeHoje) classes.push('agenda-dia-hoje')
              if ([0, 6].includes(dia.data.getDay())) {
                classes.push('agenda-dia-fds')
              }

              const feriado = feriadoDe(dia.chave)

              if (feriado) {
                classes.push(
                  feriado.facultativo
                    ? 'agenda-dia-feriado facultativo'
                    : 'agenda-dia-feriado',
                )
              }

              return (
                <td
                  key={dia.chave}
                  className={classes.join(' ')}
                  onClick={
                    dia.foraDoMes
                      ? undefined
                      : (evento) =>
                          aoAbrirDia(
                            dia,
                            evento.currentTarget.getBoundingClientRect(),
                          )
                  }
                >
                  {dia.foraDoMes ? (
                    <span className="agenda-dia-numero">
                      {String(dia.data.getDate()).padStart(2, '0')}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="agenda-dia-numero"
                      aria-label={`Abrir ${formatarPrazoDdMm(dia.data)}${
                        feriado ? ` (${feriado.nome})` : ''
                      }, ${total === 1 ? '1 atividade' : `${total} atividades`}`}
                    >
                      {String(dia.data.getDate()).padStart(2, '0')}
                    </button>
                  )}
                  {!dia.foraDoMes && <NomeDoFeriado feriado={feriado} />}
                  <SinalDoDia
                    itens={itens}
                    dosGrupos={dosGrupos}
                    chave={dia.chave}
                    chaveDeHoje={chaveDeHoje}
                  />
                  {total > 0 && (
                    <ul className="agenda-chips">
                      {etiquetas.slice(0, CHIPS_POR_DIA)}
                      {total > CHIPS_POR_DIA && (
                        <li className="agenda-chip-mais" aria-hidden="true">
                          +{total - CHIPS_POR_DIA}{' '}
                          {total - CHIPS_POR_DIA === 1 ? 'outra' : 'outras'}
                        </li>
                      )}
                    </ul>
                  )}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// Cartão com todos os detalhes de uma entrega (vista Semana e dia ampliado).
function CartaoDeEntrega({ item, cor, ordem }) {
  return (
    <li
      className={`agenda-cartao agenda-chip-${cor} materia-cor-${cor}${
        ehConcluida(item.status) ? ' agenda-chip-concluida' : ''
      }${ehAtrasada(item) ? ' agenda-chip-atrasada' : ''}`}
      style={ordem === undefined ? undefined : { '--ordem': ordem }}
    >
      <span className="agenda-cartao-hora">{formatarHora(item.prazo)}</span>
      <strong>
        <SeloAvaliativa tarefa={item} />
        {item.titulo}
      </strong>
      {item.descricao && <p>{item.descricao}</p>}
      <span className="agenda-cartao-meta">
        {item.disciplina} · {item.tipo}
      </span>
      <span className="agenda-cartao-status">{rotuloDoStatus(item)}</span>
    </li>
  )
}

/**
 * De onde a janela do dia nasce: o deslocamento do quadradinho clicado até
 * o meio da tela e o tamanho dele perto da janela (ver agenda-dia-abre).
 */
function origemDaJanela(origem) {
  if (!origem || typeof window === 'undefined') return undefined

  const x = origem.left + origem.width / 2 - window.innerWidth / 2
  const y = origem.top + origem.height / 2 - window.innerHeight / 2

  return {
    '--de-x': `${Math.round(x)}px`,
    '--de-y': `${Math.round(y)}px`,
    '--de-escala': Math.min(0.5, Math.max(0.12, origem.width / 480)),
  }
}

/** Quanto dura a volta da janela do dia até o quadradinho (ver o CSS). */
const FECHAR_DIA_MS = 260

/** Animar só onde dá (nos testes não há matchMedia) e se a pessoa quiser. */
function podeAnimar() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia) &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

// Os cartões de um dia (vista Semana e dia ampliado): entregas, prazos dos
// grupos e revisões, com todos os detalhes
function CartoesDoDia({ itens, dosGrupos, revisoesDoDia, revisoes, corDe }) {
  if (!itens.length && !dosGrupos.length && !revisoesDoDia.length) {
    return <p className="agenda-semana-vazio">Sem atividades</p>
  }

  return (
    <ul className="agenda-semana-cartoes">
      {itens.map((item, ordem) => (
        <CartaoDeEntrega
          key={item.id}
          item={item}
          cor={corDe(item.disciplina)}
          ordem={Math.min(ordem, 8)}
        />
      ))}
      {dosGrupos.map((item) => (
        <li
          key={item.id}
          className={`agenda-cartao agenda-cartao-grupo${item.cor ? ` agenda-cartao-grupo-cor materia-cor-${item.cor}` : ''}`}
        >
          <span className="agenda-cartao-hora">
            👥 {item.tipo === 'tarefa' ? 'Sua tarefa' : 'Prazo'} ·{' '}
            {formatarHora(item.data)}
          </span>
          <strong>{item.titulo}</strong>
          <span className="agenda-cartao-meta">Grupo {item.grupo}</span>
        </li>
      ))}
      {revisoesDoDia.map((sessao) => (
        <li
          key={sessao.id}
          className={`agenda-cartao agenda-cartao-revisao materia-cor-${
            sessao.materia?.cor ?? 'lilas'
          }${revisoes.feita(sessao) ? ' feita' : ''}`}
        >
          <span className="agenda-cartao-hora">
            📖 Revisão · {formatarMinutos(sessao.minutos)}
          </span>
          <strong>{sessao.prova.titulo}</strong>
          <span className="agenda-cartao-meta">{sessao.materia?.nome}</span>
          <label className="agenda-revisao-feita">
            <input
              type="checkbox"
              checked={revisoes.feita(sessao)}
              onChange={() => revisoes.alternar(sessao.id)}
            />
            Revisei
          </label>
        </li>
      ))}
    </ul>
  )
}

// Um dia do mês ampliado, por cima da página: a janela sai do dia clicado
// e, ao fechar (no ×, no Esc ou fora), volta encolhendo até ele.
function DiaAmpliado({
  dia,
  origem,
  itens,
  dosGrupos,
  revisoesDoDia,
  revisoes,
  corDe,
  aoFechar,
}) {
  const [fechando, setFechando] = useState(false)
  const jaFechando = useRef(false)

  const fechar = useCallback(() => {
    if (jaFechando.current) return
    jaFechando.current = true

    if (!podeAnimar()) {
      aoFechar()
      return
    }

    setFechando(true)
    setTimeout(aoFechar, FECHAR_DIA_MS)
  }, [aoFechar])

  useEffect(() => {
    function tecla(evento) {
      if (evento.key === 'Escape') fechar()
    }

    document.addEventListener('keydown', tecla)

    return () => document.removeEventListener('keydown', tecla)
  }, [fechar])

  const titulo = `${DIAS_POR_EXTENSO[(dia.getDay() + 6) % 7]}, ${formatarPrazoDdMm(dia)}`

  return (
    <div
      className={`agenda-dia-fundo${fechando ? ' fechando' : ''}`}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) fechar()
      }}
    >
      <section
        className="agenda-dia-janela"
        style={origemDaJanela(origem)}
        role="dialog"
        aria-modal="true"
        aria-labelledby="agenda-dia-titulo"
      >
        <header className="agenda-dia-janela-topo">
          <div>
            <h3 id="agenda-dia-titulo">{titulo}</h3>
            <NomeDoFeriado feriado={feriadoDe(chaveDoDia(dia))} />
          </div>
          <button
            type="button"
            className="agenda-dia-fechar"
            aria-label="Fechar"
            onClick={fechar}
            autoFocus
          >
            ×
          </button>
        </header>
        <CartoesDoDia
          itens={itens}
          dosGrupos={dosGrupos}
          revisoesDoDia={revisoesDoDia}
          revisoes={revisoes}
          corDe={corDe}
        />
      </section>
    </div>
  )
}

// Semana com mais detalhes: um dia por linha, com um cartão para cada entrega.
function SemanaDetalhada({ inicio, porDia, grupos, revisoes, corDe, hoje }) {
  const chaveDeHoje = chaveDoDia(hoje)

  return (
    <div className="agenda-semana">
      {diasDaSemana(inicio).map((data, indice) => {
        const chave = chaveDoDia(data)
        const itens = porDia.get(chave) ?? []
        const revisoesDoDia = revisoes?.porDia.get(chave) ?? []
        const dosGrupos = grupos?.get(chave) ?? []

        return (
          <section
            key={chave}
            className={`agenda-semana-dia${
              chave === chaveDeHoje ? ' agenda-dia-hoje' : ''
            }${feriadoDe(chave) ? ' agenda-dia-feriado' : ''}`}
            aria-label={`${DIAS_POR_EXTENSO[indice]}, ${formatarPrazoDdMm(data)}`}
          >
            <h3>
              {DIAS_POR_EXTENSO[indice]}
              <span>{formatarPrazoDdMm(data)}</span>
              <NomeDoFeriado feriado={feriadoDe(chave)} />
              <SinalDoDia
                itens={itens}
                dosGrupos={dosGrupos}
                chave={chave}
                chaveDeHoje={chaveDeHoje}
              />
            </h3>
            <CartoesDoDia
              itens={itens}
              dosGrupos={dosGrupos}
              revisoesDoDia={revisoesDoDia}
              revisoes={revisoes}
              corDe={corDe}
            />
          </section>
        )
      })}
    </div>
  )
}

function ListaDoMes({ itens, corDe }) {
  if (itens.length === 0) {
    return <p className="agenda-vazio-mes">Nenhuma atividade neste mês.</p>
  }

  return (
    <ul className="agenda-lista">
      {itens.map((item) => (
        <li
          key={item.id}
          className={`agenda-lista-item agenda-chip-${corDe(item.disciplina)} materia-cor-${corDe(item.disciplina)}${
            ehAtrasada(item) ? ' agenda-chip-atrasada' : ''
          }${ehConcluida(item.status) ? ' agenda-chip-concluida' : ''}`}
        >
          <strong>{formatarPrazoDdMm(item.prazo)}</strong>
          <span className="agenda-lista-titulo">
            <SeloAvaliativa tarefa={item} />
            {item.titulo}
          </span>
          <span className="agenda-lista-meta">
            {item.disciplina} · {item.tipo} · {descreverStatus(item)}
          </span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Filtro por matéria, num ícone na barra da agenda: abre uma listinha para
 * ligar e desligar cada matéria (vale para todas as vistas). Com alguma
 * escondida, o ícone mostra quantas estão aparecendo.
 */
function Filtro({ disciplinas, ocultas, corDe, aoAlternar, aoMostrarTodas }) {
  const [aberto, setAberto] = useState(false)
  const caixa = useRef(null)
  const escondidas = disciplinas.filter((nome) => ocultas.has(nome)).length

  // Fecha ao clicar fora ou no Esc
  useEffect(() => {
    if (!aberto) return undefined

    function fora(evento) {
      if (!caixa.current?.contains(evento.target)) setAberto(false)
    }
    function tecla(evento) {
      if (evento.key === 'Escape') setAberto(false)
    }

    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', tecla)

    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [aberto])

  return (
    <div className="agenda-filtro-caixa" ref={caixa}>
      <button
        type="button"
        className={`agenda-filtro-botao${escondidas ? ' ativo' : ''}`}
        aria-label="Filtrar por matéria"
        aria-expanded={aberto}
        title="Filtrar por matéria"
        onClick={() => setAberto((valor) => !valor)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 5h16l-6 7.5V18l-4 2v-7.5L4 5Z" />
        </svg>
        {escondidas > 0 && (
          <span className="agenda-filtro-conta">
            {disciplinas.length - escondidas}/{disciplinas.length}
          </span>
        )}
      </button>
      {aberto && (
        <div
          className="agenda-filtro-menu"
          role="group"
          aria-label="Matérias na agenda"
        >
          <div className="agenda-filtro-topo">
            <strong>Matérias</strong>
            {escondidas > 0 && (
              <button type="button" onClick={aoMostrarTodas}>
                Mostrar todas
              </button>
            )}
          </div>
          {disciplinas.length === 0 ? (
            <p className="agenda-nota">Nenhuma matéria na agenda.</p>
          ) : (
            <ul className="agenda-filtro">
              {disciplinas.map((nome) => (
                <li key={nome}>
                  <label>
                    <input
                      type="checkbox"
                      checked={!ocultas.has(nome)}
                      onChange={() => aoAlternar(nome)}
                    />
                    <span
                      className={`agenda-ponto materia-cor-${corDe(nome)}`}
                      aria-hidden="true"
                    />
                    {nome}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

function AdicionarTarefa({ materias, aoAdicionar, aoTerminar }) {
  const [materiaId, setMateriaId] = useState('')
  const [titulo, setTitulo] = useState('')
  const [tipo, setTipo] = useState(TIPOS[0])
  const [data, setData] = useState('')
  const [observacao, setObservacao] = useState('')
  const [aviso, setAviso] = useState(null)

  if (materias.length === 0) {
    return (
      <section className="agenda-adicionar">
        <h2>Adicionar tarefa</h2>
        <p className="agenda-nota">
          Cadastre uma matéria primeiro, em{' '}
          <Link to="/adicionar-materia">Adicionar matéria</Link>.
        </p>
      </section>
    )
  }

  function enviar(evento) {
    evento.preventDefault()

    if (!materiaId || !titulo.trim() || !data) {
      setAviso('Preencha a matéria, o título e a data de entrega.')
      return
    }

    aoAdicionar({
      materiaId: Number(materiaId),
      titulo: titulo.trim(),
      tipo,
      prazo: `${data}T23:59:00`,
      descricao: observacao.trim(),
    })
    setTitulo('')
    setObservacao('')
    setAviso(null)
    aoTerminar?.()
  }

  return (
    <section className="agenda-adicionar">
      <h2>Adicionar tarefa</h2>
      <form onSubmit={enviar}>
        <label>
          Matéria
          <select
            value={materiaId}
            onChange={(evento) => setMateriaId(evento.target.value)}
          >
            <option value="">Escolha a matéria</option>
            {materias.map((materia) => (
              <option key={materia.id} value={materia.id}>
                {materia.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Título
          <input
            type="text"
            value={titulo}
            maxLength={120}
            onChange={(evento) => setTitulo(evento.target.value)}
          />
        </label>
        <label>
          Tipo
          <select
            value={tipo}
            onChange={(evento) => setTipo(evento.target.value)}
          >
            {TIPOS.map((opcao) => (
              <option key={opcao}>{opcao}</option>
            ))}
          </select>
        </label>
        <label>
          Data de entrega
          <input
            type="date"
            value={data}
            onChange={(evento) => setData(evento.target.value)}
          />
        </label>
        <label>
          Observação
          <textarea
            rows="3"
            value={observacao}
            onChange={(evento) => setObservacao(evento.target.value)}
          />
        </label>
        {aviso && (
          <p className="agenda-aviso" role="alert">
            {aviso}
          </p>
        )}
        <button type="submit">Adicionar</button>
      </form>
    </section>
  )
}

export default function AgendaPage() {
  const { materias, tarefas, adicionarTarefa } = useDados()
  const todasAsRevisoes = useRevisoes()
  const dosGrupos = useCompromissosDosGrupos()
  // Vindo do "Ver tudo" do Dashboard: a agenda abre com animação
  const abrindo = Boolean(useLocation().state?.abrindo)
  const [vista, setVista] = useState('mes')
  const vistasRef = useRef(null)
  // A janela de adicionar tarefa (aberta pelo ＋ da barra): de onde ela sai
  const [adicionando, setAdicionando] = useState(null)

  // O destaque das vistas corre até o botão escolhido (posicionado direto no
  // elemento, medindo o botão; acompanha mudanças de tamanho)
  useLayoutEffect(() => {
    const grupo = vistasRef.current

    if (!grupo) return undefined

    function posicionar() {
      const ativo = grupo.querySelector('button[aria-pressed="true"]')
      const marcador = grupo.querySelector('.agenda-vistas-marcador')

      if (!ativo || !marcador) return

      marcador.style.transform = `translate(${ativo.offsetLeft}px, ${ativo.offsetTop}px)`
      marcador.style.width = `${ativo.offsetWidth}px`
      marcador.style.height = `${ativo.offsetHeight}px`
      // Só anima depois de já estar no lugar (não corre ao abrir a tela)
      requestAnimationFrame(() => grupo.classList.add('pronto'))
    }

    posicionar()

    if (typeof ResizeObserver === 'undefined') return undefined

    const observador = new ResizeObserver(posicionar)

    observador.observe(grupo)

    return () => observador.disconnect()
  }, [vista])
  const [mostrado, setMostrado] = useState(() => {
    const hoje = new Date()

    return { ano: hoje.getFullYear(), mes: hoje.getMonth() }
  })
  const [semana, setSemana] = useState(() => inicioDaSemana(new Date()))
  const [ocultas, setOcultas] = useState(() => new Set())
  const [diaAberto, setDiaAberto] = useState(null)
  // Onde estava o dia clicado, para a janela nascer dali
  const [origemDoDia, setOrigemDoDia] = useState(null)
  const itens = tarefas.map((tarefa) => ({
    ...tarefa,
    disciplina: materias.find((materia) => materia.id === tarefa.materiaId)
      ?.nome,
  }))

  function mudarMes(passo) {
    setMostrado(({ ano, mes }) => {
      const data = new Date(ano, mes + passo, 1)

      return { ano: data.getFullYear(), mes: data.getMonth() }
    })
  }

  function mudarSemana(passo) {
    setSemana(
      (inicio) =>
        new Date(
          inicio.getFullYear(),
          inicio.getMonth(),
          inicio.getDate() + passo * 7,
        ),
    )
  }

  // Fora do mês (ou semana) de hoje, o botão "Hoje" volta para ele
  const agoraMesmo = new Date()
  const noPeriodoDeHoje =
    vista === 'semana'
      ? chaveDoDia(semana) === chaveDoDia(inicioDaSemana(agoraMesmo))
      : mostrado.ano === agoraMesmo.getFullYear() &&
        mostrado.mes === agoraMesmo.getMonth()

  function irParaHoje() {
    const hoje = new Date()

    setMostrado({ ano: hoje.getFullYear(), mes: hoje.getMonth() })
    setSemana(inicioDaSemana(hoje))
  }

  function navegar(passo) {
    if (vista === 'semana') mudarSemana(passo)
    else mudarMes(passo)
  }

  // Ao trocar de vista, a nova começa no período que o aluno estava olhando.
  function escolherVista(nova) {
    if (nova === 'semana' && vista !== 'semana') {
      const hoje = new Date()
      const nesteMes =
        hoje.getFullYear() === mostrado.ano && hoje.getMonth() === mostrado.mes

      setSemana(
        inicioDaSemana(
          nesteMes ? hoje : new Date(mostrado.ano, mostrado.mes, 1),
        ),
      )
    } else if (nova !== 'semana' && vista === 'semana') {
      // Se a semana tem o dia de hoje, vale o mês de hoje; senão, o da quinta-feira.
      const dias = diasDaSemana(semana)
      const chaveDeHoje = chaveDoDia(new Date())
      const referencia =
        dias.find((dia) => chaveDoDia(dia) === chaveDeHoje) ?? dias[3]

      setMostrado({
        ano: referencia.getFullYear(),
        mes: referencia.getMonth(),
      })
    }
    setVista(nova)
  }

  function fecharDia() {
    setDiaAberto(null)
  }

  function alternarMateria(nome) {
    setOcultas((anteriores) => {
      const novas = new Set(anteriores)

      if (novas.has(nome)) novas.delete(nome)
      else novas.add(nome)

      return novas
    })
  }

  const disciplinas = materias.map((materia) => materia.nome)
  const corDe = (nome) =>
    materias.find((materia) => materia.nome === nome)?.cor ?? 'lilas'
  const visiveis = itens.filter((item) => !ocultas.has(item.disciplina))
  const porDia = agruparPorDia(visiveis)
  // Revisões só das matérias que o filtro deixa à mostra
  const revisoes = {
    ...todasAsRevisoes,
    porDia: new Map(
      [...todasAsRevisoes.porDia].map(([chave, lista]) => [
        chave,
        lista.filter((sessao) => !ocultas.has(sessao.materia?.nome)),
      ]),
    ),
  }
  const doMes = visiveis
    .filter((item) => {
      const data = new Date(item.prazo)

      return (
        data.getFullYear() === mostrado.ano && data.getMonth() === mostrado.mes
      )
    })
    .sort((a, b) => new Date(a.prazo) - new Date(b.prazo))

  const conteudo = (
    <div
      className={`agenda-grade${vista === 'aulas' ? ' agenda-grade-larga' : ''}`}
    >
      <section className="agenda-calendario" aria-label="Calendário">
        <div className="agenda-barra">
          <div
            className="agenda-vistas"
            role="group"
            aria-label="Vista"
            ref={vistasRef}
          >
            <span className="agenda-vistas-marcador" aria-hidden="true" />
            <button
              type="button"
              aria-pressed={vista === 'mes'}
              onClick={() => escolherVista('mes')}
            >
              Mês
            </button>
            <button
              type="button"
              aria-pressed={vista === 'semana'}
              onClick={() => escolherVista('semana')}
            >
              Semana
            </button>
            <button
              type="button"
              aria-pressed={vista === 'lista'}
              onClick={() => escolherVista('lista')}
            >
              Lista
            </button>
            <button
              type="button"
              aria-pressed={vista === 'aulas'}
              onClick={() => escolherVista('aulas')}
            >
              Aulas
            </button>
          </div>
          <div className="agenda-barra-direita">
            {vista !== 'aulas' && !noPeriodoDeHoje && (
              <button
                type="button"
                className="agenda-hoje"
                onClick={irParaHoje}
              >
                Hoje
              </button>
            )}
            {vista !== 'aulas' && (
              <div className="agenda-navegacao">
                <button
                  type="button"
                  aria-label={
                    vista === 'semana' ? 'Semana anterior' : 'Mês anterior'
                  }
                  onClick={() => navegar(-1)}
                >
                  ‹
                </button>
                <h2 aria-live="polite">
                  {vista === 'semana' ? (
                    descreverSemana(semana)
                  ) : (
                    <>
                      {nomeDoMes(mostrado.ano, mostrado.mes).split(' ')[0]}{' '}
                      <span className="agenda-ano">{mostrado.ano}</span>
                    </>
                  )}
                </h2>
                <button
                  type="button"
                  aria-label={
                    vista === 'semana' ? 'Próxima semana' : 'Próximo mês'
                  }
                  onClick={() => navegar(1)}
                >
                  ›
                </button>
              </div>
            )}
            {vista !== 'aulas' && (
              <button
                type="button"
                className="agenda-filtro-botao agenda-mais"
                aria-label="Adicionar tarefa"
                title="Adicionar tarefa"
                onClick={(evento) =>
                  setAdicionando(evento.currentTarget.getBoundingClientRect())
                }
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
            )}
            <Filtro
              disciplinas={disciplinas}
              ocultas={ocultas}
              corDe={corDe}
              aoAlternar={alternarMateria}
              aoMostrarTodas={() => setOcultas(new Set())}
            />
          </div>
        </div>
        {/* A key faz a vista nova aparecer com animação a cada troca */}
        <div key={vista} className="agenda-vista">
          {vista === 'aulas' ? (
            <GradeDaSemana
              materias={materias.filter(
                (materia) => !ocultas.has(materia.nome),
              )}
            />
          ) : vista === 'mes' ? (
            <Calendario
              ano={mostrado.ano}
              mes={mostrado.mes}
              porDia={porDia}
              grupos={dosGrupos}
              revisoes={revisoes}
              corDe={corDe}
              hoje={new Date()}
              aoAbrirDia={(dia, origem) => {
                setOrigemDoDia(origem ?? null)
                setDiaAberto(dia.data)
              }}
            />
          ) : vista === 'semana' ? (
            <SemanaDetalhada
              inicio={semana}
              porDia={porDia}
              grupos={dosGrupos}
              revisoes={revisoes}
              corDe={corDe}
              hoje={new Date()}
            />
          ) : (
            <ListaDoMes itens={doMes} corDe={corDe} />
          )}
        </div>
      </section>
      {adicionando && (
        <JanelaNaPagina
          origem={adicionando}
          largura={400}
          rotulo="Adicionar tarefa"
          className="agenda-janela-adicionar"
          aoFechar={() => setAdicionando(null)}
        >
          {(fechar) => (
            <AdicionarTarefa
              materias={materias}
              aoAdicionar={adicionarTarefa}
              aoTerminar={() => fechar()}
            />
          )}
        </JanelaNaPagina>
      )}
      {vista !== 'aulas' && <GraficoDeEntregas itens={visiveis} />}
    </div>
  )

  return (
    <div className={`agenda-pagina${abrindo ? ' agenda-abrindo' : ''}`}>
      <h1 className="titulo-pagina">Agenda</h1>
      <p className="subtitulo-pagina">
        Organize seus compromissos acadêmicos e nunca perca um prazo.
      </p>
      {conteudo}
      {diaAberto && vista === 'mes' && (
        <DiaAmpliado
          dia={diaAberto}
          origem={origemDoDia}
          itens={porDia.get(chaveDoDia(diaAberto)) ?? []}
          dosGrupos={dosGrupos.get(chaveDoDia(diaAberto)) ?? []}
          revisoesDoDia={revisoes?.porDia.get(chaveDoDia(diaAberto)) ?? []}
          revisoes={revisoes}
          corDe={corDe}
          aoFechar={fecharDia}
        />
      )}
    </div>
  )
}

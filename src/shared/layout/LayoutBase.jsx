import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { APP } from '../../config/app'
import { nomeDoSemestre } from '../../dados/armazenamento'
import { useDados } from '../../dados/useDados'
import { useLembretes } from '../lembretes/useLembretes'
import {
  useGruposEmSegundoPlano,
  useNovidadesDaComunidade,
} from '../../features/comunidade/meusGrupos'
import { useBichinho } from '../gatinhos/useBichinho'
import ConfiguracoesPage from '../../features/configuracoes/ConfiguracoesPage'
import { usePreferencias } from '../preferencias'
import { useTelaPequena } from '../useTelaPequena'
import Icone from './Icone'
import AlertaPodeNao from './AlertaPodeNao'
import { temAtrasadas } from './alerta'
import CeuDoDia from './CeuDoDia'
import CeuEstrelado from './CeuEstrelado'
import Mascote from './Mascote'
import BordoesSemGatinho from './BordoesSemGatinho'
import CartaoHoje from './CartaoHoje'
import Lembrete from './Lembrete'
import RelogioDeEstudo from './RelogioDeEstudo'
import QuadroDaSemana from './QuadroDaSemana'
import RastroDeBrilho from './RastroDeBrilho'
import Tutorial from './Tutorial'
import BoasVindas from '../../features/estudo/BoasVindas'
import './LayoutBase.css'

const itens = [
  { para: '/dashboard', rotulo: 'Dashboard', icone: 'inicio' },
  { para: '/agenda', rotulo: 'Agenda', icone: 'calendario' },
  { para: '/post-it', rotulo: 'Post it', icone: 'notas' },
  { para: '/comunidade', rotulo: 'Comunidade', icone: 'pessoas' },
  {
    para: '/adicionar-materia',
    rotulo: 'Adicionar matéria',
    curto: 'Adicionar',
    icone: 'mais',
  },
]

/** Menu do modo estudo: a Comunidade dá lugar ao Acompanhamento. */
const itensDoEstudo = [
  { para: '/estudo', rotulo: 'Início', icone: 'inicio', fim: true },
  { para: '/estudo/cronograma', rotulo: 'Cronograma', icone: 'calendario' },
  { para: '/estudo/quadro', rotulo: 'Quadro', icone: 'notas' },
  {
    para: '/estudo/acompanhamento',
    rotulo: 'Acompanhamento',
    curto: 'Acompanhar',
    icone: 'grafico',
  },
  { para: '/estudo/materias', rotulo: 'Matérias', icone: 'livro' },
]

/** Moldura das telas: menu de caderno na lateral (barra inferior no celular). */
export default function LayoutBase() {
  const {
    salvou,
    semestre,
    semestres,
    escolherSemestre,
    tarefas,
    materias,
    todos,
  } = useDados()
  // Dia de chuva (atividade atrasada): o gatinho dorme na casinha
  const chuva = temAtrasadas(tarefas)
  const [configAberta, setConfigAberta] = useState(false)
  // No celular o menu vira a barra de baixo: o gatinho vai para cima do
  // título da tela. Só um gatinho existe por vez (miados não se repetem).
  const celular = useTelaPequena()
  // Atrasos e faltas deixam o gatinho chateado; tudo em dia, jardim
  // florido. No computador ele vive num bichinho virtual (ver useBichinho)
  // (dá para desligar nas Configurações).
  const { cantinho, ceu, vidro, fonte, objetivo } = usePreferencias()
  const estudo = objetivo === 'estudo'
  const menu = estudo ? itensDoEstudo : itens

  // Avisos do navegador (prova amanhã, entrega hoje...), se ligados
  useLembretes()
  // Grupos da Comunidade andam com o servidor de tempos em tempos
  useGruposEmSegundoPlano()
  const novidades = useNovidadesDaComunidade()

  // Tamanho do texto: o CSS (index.css) olha para data-fonte e muda a letra
  // da página; o que é medido em rem cresce junto
  useEffect(() => {
    const raiz = document.documentElement

    if (fonte === 'normal') delete raiz.dataset.fonte
    else raiz.dataset.fonte = fonte

    return () => {
      delete raiz.dataset.fonte
    }
  }, [fonte])

  // Vidro líquido: o CSS (styles/vidro-liquido.css) olha para data-vidro
  useEffect(() => {
    if (vidro) document.documentElement.dataset.vidro = ''
    else delete document.documentElement.dataset.vidro

    return () => {
      delete document.documentElement.dataset.vidro
    }
  }, [vidro])
  const gatinho = cantinho === 'gatinho'
  // Sem gatinho na tela, o bichinho também para (os dias não contam)
  const comBichinho = !celular && gatinho
  const bichinho = useBichinho({
    tarefas,
    materias,
    ativo: gatinho,
    comBotoes: !celular,
  })
  const cantoRef = useRef(null)
  const linksRef = useRef(null)
  const { pathname } = useLocation()

  // O destaque do menu corre até a tela escolhida (como as vistas da
  // Agenda): posicionado direto no elemento, medindo o link ativo
  useLayoutEffect(() => {
    const lista = linksRef.current

    if (!lista) return undefined

    function posicionar() {
      const marcador = lista.querySelector('.layout-links-marcador')
      const ativo = lista.querySelector('a.active')

      if (!marcador) return
      if (!ativo) {
        marcador.style.opacity = '0'
        return
      }

      const base = lista.getBoundingClientRect()
      const caixa = ativo.getBoundingClientRect()

      marcador.style.opacity = '1'
      marcador.style.transform = `translate(${caixa.left - base.left}px, ${
        caixa.top - base.top
      }px)`
      marcador.style.width = `${caixa.width}px`
      marcador.style.height = `${caixa.height}px`
      // Só anima depois de já estar no lugar (não corre ao abrir o site)
      requestAnimationFrame(() => lista.classList.add('pronto'))
    }

    posicionar()

    if (typeof ResizeObserver === 'undefined') return undefined

    const observador = new ResizeObserver(posicionar)

    observador.observe(lista)

    return () => observador.disconnect()
  }, [pathname])
  const fecharConfig = useCallback(() => setConfigAberta(false), [])

  // Fecha o painel ao clicar fora dele (e fora da engrenagem).
  useEffect(() => {
    if (!configAberta) return undefined

    function clique(evento) {
      if (!cantoRef.current?.contains(evento.target)) setConfigAberta(false)
    }

    document.addEventListener('mousedown', clique)

    return () => document.removeEventListener('mousedown', clique)
  }, [configAberta])

  return (
    <div className="layout">
      <nav className="layout-menu" aria-label="Menu principal">
        <div className="layout-marca-bloco">
          <p className="layout-marca">{APP.nome}</p>
          {/* No alto do menu: gatinho, relógio de estudo, "Hoje" ou lembrete */}
          {!celular && gatinho && (
            <Mascote
              noMenu
              chuva={chuva}
              felicidade={bichinho.felicidade}
              bichinho={comBichinho ? bichinho : null}
            />
          )}
          {!celular && cantinho === 'relogio' && <RelogioDeEstudo />}
          {!celular && cantinho === 'hoje' && <CartaoHoje />}
          {!celular && cantinho === 'lembrete' && <Lembrete />}
        </div>

        <ul className="layout-links" ref={linksRef}>
          <li className="layout-links-marcador" aria-hidden="true" />
          {menu.map((item) => (
            <li key={item.para}>
              <NavLink to={item.para} end={item.fim}>
                <Icone nome={item.icone} />
                {item.curto ? (
                  <>
                    <span className="layout-so-computador">{item.rotulo}</span>
                    <span className="layout-so-celular">{item.curto}</span>
                  </>
                ) : (
                  <span>{item.rotulo}</span>
                )}
                {item.para === '/comunidade' && novidades > 0 && (
                  <span
                    className="layout-novidades"
                    aria-label={`${novidades} ${novidades === 1 ? 'novidade' : 'novidades'}`}
                  >
                    {novidades}
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        {!estudo && <QuadroDaSemana />}
      </nav>

      <div className="layout-coluna">
        <CeuEstrelado comLua={ceu} />
        {/* Sem céu animado: nada de sol, nuvens, chuva nem lua */}
        {ceu && <CeuDoDia />}
        <div className="layout-semestre" ref={cantoRef}>
          {/* O semestre é da faculdade: no modo estudo, só a engrenagem */}
          {!estudo && (
            <>
              <label htmlFor="layout-semestre">Semestre</label>
              <select
                id="layout-semestre"
                value={semestre}
                onChange={(evento) => escolherSemestre(evento.target.value)}
              >
                {semestres.map((opcao) => (
                  <option key={opcao} value={opcao}>
                    {nomeDoSemestre(opcao)}
                  </option>
                ))}
              </select>
            </>
          )}
          <button
            type="button"
            className={`layout-config${configAberta ? ' active' : ''}`}
            aria-label="Configurações"
            aria-expanded={configAberta}
            aria-controls="config-painel"
            title="Configurações"
            onClick={() => setConfigAberta((aberta) => !aberta)}
          >
            <Icone nome="engrenagem" />
          </button>
          {configAberta && <ConfiguracoesPage aoFechar={fecharConfig} />}
        </div>
        {!salvou && (
          <p className="layout-aviso" role="alert">
            Não foi possível guardar os dados neste navegador. Faça um backup
            nas Configurações (engrenagem no topo) antes de fechar a página.
          </p>
        )}
        <main className="layout-conteudo">
          {celular && gatinho && (
            <div className="layout-mascote-celular">
              <Mascote />
            </div>
          )}
          {celular && cantinho === 'relogio' && <RelogioDeEstudo compacto />}
          {celular && cantinho === 'hoje' && <CartaoHoje compacto />}
          {celular && cantinho === 'lembrete' && <Lembrete compacto />}
          <Outlet />
        </main>
        <AlertaPodeNao />
        {!gatinho && <BordoesSemGatinho />}
        <RastroDeBrilho />
        {/* Primeiro acesso (nada cadastrado ainda): o tour pelo site, que
            mostra as telas da faculdade */}
        {objetivo === 'entregas' && (
          <Tutorial
            primeiroAcesso={
              todos.materias.length === 0 && todos.tarefas.length === 0
            }
          />
        )}
        {/* Quem acabou de chegar escolhe para que vai usar o app */}
        {objetivo === null && <BoasVindas />}
      </div>
    </div>
  )
}

import { useState } from 'react'
import { useNavigate } from 'react-router'
import { APP } from '../../config/app'
import { lerPreferencias, mudarPreferencia } from '../../shared/preferencias'
import { alterarEstudo, lerEstudo } from './estudoStore'
import HorariosLivres from './HorariosLivres'
import { FormularioDoObjetivo } from './MateriasDeEstudo'
import './Estudo.css'

const OPCOES = [
  {
    id: 'entregas',
    titulo: 'Organizar a faculdade',
    texto:
      'Matérias do semestre, entregas, provas, faltas e notas, com agenda e quadro de tarefas.',
  },
  {
    id: 'estudo',
    titulo: 'Estudar para uma prova',
    texto:
      'Concurso, vestibular ou escola: seus horários de estudo preenchidos com o conteúdo, revisões no tempo certo e acompanhamento do seu domínio.',
  },
]

/**
 * Boas-vindas de quem abre o app pela primeira vez: para que vai usar. A
 * resposta muda o menu e as telas (dá para trocar depois, nas
 * Configurações). No estudo, já pergunta o objetivo.
 */
export default function BoasVindas() {
  const navegar = useNavigate()
  const [passo, setPasso] = useState('modo')

  function escolherEntregas() {
    mudarPreferencia('objetivo', 'entregas')
    navegar('/dashboard')
  }

  function guardarObjetivo(objetivo) {
    if (objetivo) alterarEstudo((atual) => ({ ...atual, objetivo }))
    setPasso('horarios')
  }

  // Termina: com os horários livres (ou sem, para preencher depois), vai
  // cadastrar as matérias
  function comecarEstudo(horarios) {
    if (horarios) alterarEstudo((atual) => ({ ...atual, horarios }))
    // No estudo, o relógio fica no alto do menu, no lugar do lembrete
    if (lerPreferencias().cantinho === 'lembrete') {
      mudarPreferencia('cantinho', 'relogio')
    }
    mudarPreferencia('objetivo', 'estudo')
    navegar('/estudo/materias')
  }

  return (
    <div
      className="boas-vindas"
      role="dialog"
      aria-modal="true"
      aria-labelledby="boas-vindas-titulo"
    >
      <div className="boas-vindas-caixa">
        {passo === 'modo' ? (
          <>
            <p className="boas-vindas-marca">{APP.nome}</p>
            <h1 id="boas-vindas-titulo">Para que você vai usar o app?</h1>
            <p className="boas-vindas-texto">
              O app se ajusta ao que você precisa. Dá para trocar depois, nas
              Configurações.
            </p>
            <div className="boas-vindas-opcoes">
              {OPCOES.map((opcao) => (
                <button
                  key={opcao.id}
                  type="button"
                  className="boas-vindas-opcao"
                  onClick={() =>
                    opcao.id === 'entregas'
                      ? escolherEntregas()
                      : setPasso('objetivo')
                  }
                >
                  <strong>{opcao.titulo}</strong>
                  <span>{opcao.texto}</span>
                </button>
              ))}
            </div>
          </>
        ) : passo === 'objetivo' ? (
          <>
            <button
              type="button"
              className="boas-vindas-voltar"
              onClick={() => setPasso('modo')}
            >
              ‹ Voltar
            </button>
            <p className="boas-vindas-passo">Passo 1 de 2</p>
            <h1 id="boas-vindas-titulo">Qual é o seu objetivo?</h1>
            <p className="boas-vindas-texto">
              Com a data da prova, o Início mostra quanto tempo falta.
            </p>
            <FormularioDoObjetivo
              objetivo={lerEstudo().objetivo}
              textoDoBotao="Continuar"
              aoSalvar={guardarObjetivo}
            />
            <button
              type="button"
              className="boas-vindas-pular"
              onClick={() => guardarObjetivo(null)}
            >
              Preencher depois
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="boas-vindas-voltar"
              onClick={() => setPasso('objetivo')}
            >
              ‹ Voltar
            </button>
            <p className="boas-vindas-passo">Passo 2 de 2</p>
            <span id="boas-vindas-titulo" className="so-leitor">
              Seus horários livres
            </span>
            <HorariosLivres
              horarios={lerEstudo().horarios}
              textoDoBotao="Começar"
              aoSalvar={comecarEstudo}
            />
            <button
              type="button"
              className="boas-vindas-pular"
              onClick={() => comecarEstudo(null)}
            >
              Preencher depois
            </button>
          </>
        )}
      </div>
    </div>
  )
}

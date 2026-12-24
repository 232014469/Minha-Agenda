// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter } from 'react-router'
import DadosProvider from '../../dados/DadosProvider'
import AgendaPage from './AgendaPage'
import { CHAVE } from '../../dados/armazenamento'

function guardar(dados) {
  localStorage.setItem(CHAVE, JSON.stringify(dados))
}

function abrir() {
  return render(
    <MemoryRouter>
      <DadosProvider>
        <AgendaPage />
      </DadosProvider>
    </MemoryRouter>,
  )
}

function iso(dias) {
  const data = new Date()

  data.setDate(data.getDate() + dias)

  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')

  return `${data.getFullYear()}-${mes}-${dia}T12:00:00`
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('Agenda sem matérias', () => {
  it('pede para cadastrar uma matéria antes de adicionar tarefas', () => {
    abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar tarefa' }))

    expect(
      screen.getByRole('link', { name: 'Adicionar matéria' }),
    ).toHaveAttribute('href', '/adicionar-materia')
    expect(
      screen.queryByRole('button', { name: 'Adicionar' }),
    ).not.toBeInTheDocument()
  })
})

describe('Agenda com dados', () => {
  beforeEach(() => {
    guardar({
      versao: 1,
      semestre: '',
      materias: [{ id: 1, nome: 'Cálculo', periodo: '', cor: 'verde' }],
      tarefas: [
        {
          id: 1,
          materiaId: 1,
          titulo: 'Lista 1',
          tipo: 'Lista',
          prazo: iso(0),
          status: 'A_FAZER',
        },
      ],
    })
  })

  it('mostra a tarefa no calendário e na lista', () => {
    abrir()

    expect(screen.getAllByText(/Lista 1/).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'Lista' }))
    expect(screen.getAllByText(/Lista 1/).length).toBeGreaterThan(0)
  })

  it('amplia o dia ao clicar no calendário do mês e fecha no Esc', () => {
    abrir()

    fireEvent.click(screen.getByRole('button', { name: /, 1 atividade$/ }))

    const janela = screen.getByRole('dialog')

    expect(janela).toHaveTextContent('Lista 1')
    expect(janela).toHaveTextContent('Cálculo · Lista')

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /, 1 atividade$/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('cadastra uma nova tarefa e guarda no navegador', () => {
    abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar tarefa' }))

    fireEvent.change(screen.getByLabelText('Matéria'), {
      target: { value: '1' },
    })
    fireEvent.change(screen.getByLabelText('Título'), {
      target: { value: 'Prova 2' },
    })
    fireEvent.change(screen.getByLabelText('Data de entrega'), {
      target: { value: iso(0).slice(0, 10) },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))

    const salvo = JSON.parse(localStorage.getItem(CHAVE))

    expect(salvo.tarefas.map((tarefa) => tarefa.titulo)).toContain('Prova 2')
    // A janela de adicionar fecha sozinha depois de salvar
    expect(screen.queryByLabelText('Título')).not.toBeInTheDocument()
  })

  it('oferece os novos tipos e salva o escolhido', () => {
    abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar tarefa' }))

    const tipos = Array.from(
      screen.getByLabelText('Tipo').querySelectorAll('option'),
      (opcao) => opcao.textContent,
    )

    expect(tipos).toEqual(expect.arrayContaining(['Apresentação', 'Outro']))

    fireEvent.change(screen.getByLabelText('Matéria'), {
      target: { value: '1' },
    })
    fireEvent.change(screen.getByLabelText('Título'), {
      target: { value: 'Seminário de grupo' },
    })
    fireEvent.change(screen.getByLabelText('Tipo'), {
      target: { value: 'Apresentação' },
    })
    fireEvent.change(screen.getByLabelText('Data de entrega'), {
      target: { value: iso(0).slice(0, 10) },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))

    const salvo = JSON.parse(localStorage.getItem(CHAVE))

    expect(salvo.tarefas.at(-1).tipo).toBe('Apresentação')
  })

  it('avisa quando faltam campos', () => {
    abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar tarefa' }))

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Preencha a matéria')
  })

  it('filtra por matéria pelo ícone da barra', () => {
    abrir()

    expect(
      screen.queryByRole('button', { name: 'Quadro' }),
    ).not.toBeInTheDocument()
    expect(screen.getAllByText(/Lista 1/).length).toBeGreaterThan(0)

    const filtro = screen.getByRole('button', { name: 'Filtrar por matéria' })

    fireEvent.click(filtro)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Cálculo' }))

    expect(screen.queryByText(/Lista 1/)).not.toBeInTheDocument()
    expect(filtro).toHaveTextContent('0/1')

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar todas' }))
    expect(screen.getAllByText(/Lista 1/).length).toBeGreaterThan(0)
  })
})

describe('Agenda e feriados', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('destaca o feriado no calendário do mês', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 10, 12))
    abrir()

    expect(screen.getByTitle('Feriado: Natal')).toHaveTextContent('Natal')
    expect(screen.getByTitle('Feriado: Natal').closest('td')).toHaveClass(
      'agenda-dia-feriado',
    )
    expect(
      screen.getByRole('button', { name: /Abrir 25\/12 \(Natal\)/ }),
    ).toBeInTheDocument()
  })
})

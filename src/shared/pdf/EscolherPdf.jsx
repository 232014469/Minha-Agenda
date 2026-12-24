import { useId, useRef, useState } from 'react'
import { ehPdf, textoDoPdf } from './textoDoPdf'
import './EscolherPdf.css'

/**
 * Botão de escolher um PDF (ou soltar o arquivo em cima dele): lê o texto
 * aqui no aparelho e entrega em `aoLer(texto)`. Enquanto lê, mostra
 * "Lendo…"; se não der para ler, avisa (dá para colar o texto do mesmo
 * jeito).
 */
export default function EscolherPdf({ rotulo = 'Escolher o PDF', aoLer }) {
  const id = useId()
  const entrada = useRef(null)
  const [estado, setEstado] = useState(null)
  const [arrastando, setArrastando] = useState(false)

  async function ler(arquivo) {
    if (!arquivo) return
    if (!ehPdf(arquivo)) {
      setEstado({ erro: 'Esse arquivo não é um PDF.' })
      return
    }

    setEstado({ lendo: arquivo.name })

    try {
      const texto = await textoDoPdf(arquivo)

      setEstado(null)
      aoLer(texto, arquivo)
    } catch {
      setEstado({
        erro: 'Não consegui ler esse PDF. Tente de novo ou cole o texto.',
      })
    }
  }

  return (
    <div
      className={`escolher-pdf${arrastando ? ' arrastando' : ''}`}
      onDragOver={(evento) => {
        evento.preventDefault()
        setArrastando(true)
      }}
      onDragLeave={() => setArrastando(false)}
      onDrop={(evento) => {
        evento.preventDefault()
        setArrastando(false)
        ler(evento.dataTransfer.files?.[0])
      }}
    >
      <input
        ref={entrada}
        id={id}
        type="file"
        accept="application/pdf,.pdf"
        className="escolher-pdf-entrada"
        onChange={(evento) => {
          ler(evento.target.files?.[0])
          // Escolher o mesmo arquivo de novo também lê
          evento.target.value = ''
        }}
      />
      <button
        type="button"
        className="secao-botao escolher-pdf-botao"
        disabled={Boolean(estado?.lendo)}
        onClick={() => entrada.current?.click()}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
          <path d="M14 3v5h5M12 18v-6M9.5 14.5 12 12l2.5 2.5" />
        </svg>
        {estado?.lendo ? 'Lendo o PDF…' : rotulo}
      </button>
      <span className="escolher-pdf-dica">ou solte o arquivo aqui</span>
      {estado?.erro && (
        <p className="escolher-pdf-erro" role="alert">
          {estado.erro}
        </p>
      )}
    </div>
  )
}

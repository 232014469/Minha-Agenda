import './RostoDoBalanco.css'

/**
 * Os sinais do balanço, minimalistas como o resto do app: um círculo de
 * fundo bem clarinho e o desenho em traço fino, na cor do sinal. Fica dentro
 * de um `<span className="agenda-dia-balanco {tipo}">` (o círculo).
 */
export default function RostoDoBalanco({ tipo }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      {tipo === 'tudo' && (
        // Joinha em traço
        <path d="M6.2 9.4v5.4M8.2 14.8h5c.6 0 1.1-.4 1.2-1l.8-3.6c.1-.7-.4-1.3-1.1-1.3h-2.6V6.6c0-.7-.5-1.2-1.1-1.2L8.2 9.4z" />
      )}
      {tipo === 'faltou' && (
        <>
          <circle cx="7.6" cy="8.6" r="0.9" className="ponto" />
          <circle cx="12.4" cy="8.6" r="0.9" className="ponto" />
          <path d="M7.4 13.6c1.4-1.3 3.8-1.3 5.2 0" />
        </>
      )}
      {tipo === 'bravo' && (
        <>
          <circle cx="7.8" cy="9.8" r="0.9" className="ponto" />
          <circle cx="12.2" cy="9.8" r="0.9" className="ponto" />
          <path d="M7.6 14.2c1.3-1.4 3.5-1.4 4.8 0" />
        </>
      )}
    </svg>
  )
}

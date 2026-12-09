import { useEffect, useRef, useState } from 'react'
import { TAMANHO_MAXIMO_DA_FOTO } from './grupo'
import {
  arrastarFoto,
  MAXIMO_DO_ARQUIVO,
  mensagemDaFoto,
  PROPORCAO,
  recorteDaFoto,
  SAIDA,
} from './fotoDoMembro'

const PREVIA = { largura: 156, altura: Math.round(156 / PROPORCAO) }

/**
 * Foto do iPhone (HEIC/HEIF): o tipo às vezes vem vazio, então olha também
 * o nome do arquivo.
 */
const ehHeic = (arquivo) =>
  /hei[cf]/i.test(arquivo.type) || /\.hei[cf]$/i.test(arquivo.name ?? '')

/** Abre um arquivo (ou blob) como imagem; null se o navegador não entende. */
function abrirImagem(arquivo) {
  return new Promise((resolver) => {
    const endereco = URL.createObjectURL(arquivo)
    const imagem = new Image()

    imagem.onload = () => resolver(imagem)
    imagem.onerror = () => {
      URL.revokeObjectURL(endereco)
      resolver(null)
    }
    imagem.src = endereco
  })
}

/** Desenha o recorte da imagem num canvas do tamanho dele. */
function desenhar(canvas, imagem, ajuste) {
  const contexto = canvas.getContext('2d')
  const { sx, sy, sw, sh } = recorteDaFoto(
    { largura: imagem.naturalWidth, altura: imagem.naturalHeight },
    ajuste,
  )

  contexto.clearRect(0, 0, canvas.width, canvas.height)
  contexto.imageSmoothingQuality = 'high'
  contexto.drawImage(imagem, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
}

/** O recorte em tamanho de foto do grupo, o mais leve que couber. */
function exportar(imagem, ajuste) {
  const canvas = document.createElement('canvas')

  canvas.width = SAIDA.largura
  canvas.height = SAIDA.altura
  desenhar(canvas, imagem, ajuste)

  for (const qualidade of [0.82, 0.7, 0.55, 0.4]) {
    let dados = canvas.toDataURL('image/webp', qualidade)

    // Navegador sem webp: devolve png; aí vai jpeg
    if (!dados.startsWith('data:image/webp')) {
      dados = canvas.toDataURL('image/jpeg', qualidade)
    }
    if (dados.length <= TAMANHO_MAXIMO_DA_FOTO) return dados
  }

  return null
}

/**
 * Ajustar a foto: a prévia já tem o formato do hexágono do organograma.
 * Arraste para escolher a parte que aparece e use o zoom para aproximar;
 * a imagem nunca estica.
 */
function AjustarFoto({ imagem, aoSalvar, aoCancelar }) {
  const canvas = useRef(null)
  const arrasto = useRef(null)
  const [ajuste, setAjuste] = useState({ zoom: 1, x: 0, y: 0 })
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (canvas.current) desenhar(canvas.current, imagem, ajuste)
  }, [imagem, ajuste])

  return (
    <div className="foto-ajustar">
      <canvas
        ref={canvas}
        className="foto-previa"
        width={PREVIA.largura * 2}
        height={PREVIA.altura * 2}
        style={{ width: PREVIA.largura, height: PREVIA.altura }}
        aria-label="Prévia da foto no hexágono. Arraste para mudar a parte que aparece."
        role="img"
        onPointerDown={(evento) => {
          evento.currentTarget.setPointerCapture?.(evento.pointerId)
          arrasto.current = { x: evento.clientX, y: evento.clientY }
        }}
        onPointerMove={(evento) => {
          if (!arrasto.current) return

          const dx = evento.clientX - arrasto.current.x
          const dy = evento.clientY - arrasto.current.y

          arrasto.current = { x: evento.clientX, y: evento.clientY }
          setAjuste((atual) => ({
            ...atual,
            ...arrastarFoto(atual, dx, dy, PREVIA.largura, atual.zoom),
          }))
        }}
        onPointerUp={() => {
          arrasto.current = null
        }}
        onPointerCancel={() => {
          arrasto.current = null
        }}
      />
      <label className="foto-zoom">
        Zoom
        <input
          type="range"
          min="1"
          max="4"
          step="0.01"
          value={ajuste.zoom}
          onChange={(evento) =>
            setAjuste((atual) => ({
              ...atual,
              zoom: Number(evento.target.value),
            }))
          }
        />
      </label>
      <p className="comu-nota">
        Arraste a foto para escolher o que aparece. Ela não estica: o formato já
        é o do organograma.
      </p>
      {erro && (
        <p className="comu-nota comu-erro" role="alert">
          {erro}
        </p>
      )}
      <div className="comu-form-botoes">
        <button type="button" className="comu-botao" onClick={aoCancelar}>
          Cancelar
        </button>
        <button
          type="button"
          className="comu-botao comu-botao-forte"
          onClick={() => {
            const dados = exportar(imagem, ajuste)

            if (dados) aoSalvar(dados)
            else setErro(mensagemDaFoto('nao-coube'))
          }}
        >
          Usar esta foto
        </button>
      </div>
    </div>
  )
}

/**
 * A sua foto no organograma (só a sua: cada um põe a própria). Escolher a
 * imagem abre o ajuste; dá para trocar ou tirar depois.
 */
export function FotoDoPerfil({ foto, aoSalvar, aoTirar }) {
  const [imagem, setImagem] = useState(null)
  const [erro, setErro] = useState('')
  const [convertendo, setConvertendo] = useState(false)
  const entrada = useRef(null)

  async function escolher(evento) {
    const arquivo = evento.target.files?.[0]

    evento.target.value = ''
    if (!arquivo) return

    const heic = ehHeic(arquivo)
    const falhou = (motivo) => setErro(mensagemDaFoto(motivo, arquivo))

    if (!heic && !arquivo.type.startsWith('image/')) {
      falhou('nao-imagem')
      return
    }
    if (arquivo.size > MAXIMO_DO_ARQUIVO) {
      falhou('grande-demais')
      return
    }

    setErro('')
    // O Safari abre HEIC sozinho; os outros navegadores, não: aí converte
    let aberta = await abrirImagem(arquivo)

    if (!aberta && heic) {
      setConvertendo(true)
      try {
        let heicTo

        try {
          ;({ heicTo } = await import('heic-to'))
        } catch {
          falhou('heic-sem-conversor')
          return
        }
        try {
          aberta = await abrirImagem(
            await heicTo({ blob: arquivo, type: 'image/jpeg', quality: 0.9 }),
          )
        } catch {
          aberta = null
        }
        if (!aberta) {
          falhou('heic-falhou')
          return
        }
      } finally {
        setConvertendo(false)
      }
    }

    if (aberta) setImagem(aberta)
    else falhou('nao-abriu')
  }

  function fecharAjuste() {
    if (imagem) URL.revokeObjectURL(imagem.src)
    setImagem(null)
  }

  if (imagem) {
    return (
      <AjustarFoto
        imagem={imagem}
        aoCancelar={fecharAjuste}
        aoSalvar={(dados) => {
          fecharAjuste()
          aoSalvar(dados)
        }}
      />
    )
  }

  return (
    <div className="foto-perfil">
      <span className="foto-mini" aria-hidden="true">
        {foto ? <img src={foto} alt="" /> : '📷'}
      </span>
      <div className="foto-perfil-acoes">
        <strong>Sua foto no organograma</strong>
        <span>
          <button
            type="button"
            className="comu-link"
            onClick={() => entrada.current?.click()}
          >
            {foto ? 'Trocar foto' : 'Pôr uma foto'}
          </button>
          {foto && (
            <>
              {' · '}
              <button
                type="button"
                className="comu-link comu-perigo"
                onClick={aoTirar}
              >
                Tirar
              </button>
            </>
          )}
        </span>
        {convertendo && (
          <small role="status">Convertendo a foto do iPhone…</small>
        )}
        {erro && (
          <small className="comu-erro foto-erro" role="alert">
            {erro}
          </small>
        )}
      </div>
      <input
        ref={entrada}
        type="file"
        accept="image/*,.heic,.heif"
        hidden
        onChange={escolher}
      />
    </div>
  )
}

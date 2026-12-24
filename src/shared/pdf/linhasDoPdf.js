/**
 * Monta o texto de uma página de PDF como o "copiar e colar" do Preview faz
 * quando as colunas vêm lado a lado: os pedaços na mesma altura viram uma
 * linha (da esquerda para a direita) e um vão grande entre dois pedaços
 * (outra coluna) vira dois espaços ou mais, que é o que os leitores do
 * histórico e do atestado usam para separar as colunas.
 *
 * `itens`: os itens de texto do pdf.js ({ str, transform, width, height }).
 */
export function linhasDoPdf(itens) {
  const pedacos = itens
    .filter((item) => typeof item.str === 'string' && item.str.trim())
    .map((item) => ({
      texto: item.str,
      x: item.transform[4],
      y: item.transform[5],
      largura: item.width || 0,
      altura: Math.abs(item.height || item.transform[3] || 10),
    }))
    // De cima para baixo (no PDF, y cresce para cima) e da esquerda para a
    // direita
    .sort((a, b) => b.y - a.y || a.x - b.x)

  const linhas = []

  pedacos.forEach((pedaco) => {
    const linha = linhas.at(-1)

    // Mesma linha: a altura bate (com folga de meia letra, para pedaços em
    // negrito ou de fonte um pouco diferente)
    if (linha && Math.abs(linha.y - pedaco.y) <= linha.altura * 0.5) {
      linha.pedacos.push(pedaco)
    } else {
      linhas.push({ y: pedaco.y, altura: pedaco.altura, pedacos: [pedaco] })
    }
  })

  return linhas
    .map(({ pedacos: daLinha }) => {
      const ordenados = [...daLinha].sort((a, b) => a.x - b.x)

      return ordenados
        .map((pedaco, indice) => {
          if (indice === 0) return pedaco.texto

          const anterior = ordenados[indice - 1]
          const letra =
            anterior.largura / Math.max(1, anterior.texto.length) ||
            anterior.altura * 0.5
          const vao = pedaco.x - (anterior.x + anterior.largura)
          const separador =
            vao > letra * 1.8
              ? '   '
              : vao > letra * 0.2 &&
                  !/\s$/.test(anterior.texto) &&
                  !/^\s/.test(pedaco.texto)
                ? ' '
                : ''

          return separador + pedaco.texto
        })
        .join('')
        .replace(/\s+$/, '')
    })
    .join('\n')
}

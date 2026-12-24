import { linhasDoPdf } from './linhasDoPdf'

/**
 * O texto de um arquivo PDF, página por página, lido aqui mesmo no
 * navegador (o arquivo não é enviado para lugar nenhum). O leitor de PDF só
 * é baixado na primeira vez que alguém escolhe um arquivo.
 */
export async function textoDoPdf(arquivo) {
  const [{ getDocument, GlobalWorkerOptions }, { default: trabalhador }] =
    await Promise.all([
      import('pdfjs-dist/legacy/build/pdf.min.mjs'),
      import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
    ])

  GlobalWorkerOptions.workerSrc = trabalhador

  const dados = new Uint8Array(await arquivo.arrayBuffer())
  const tarefa = getDocument({ data: dados, verbosity: 0 })
  const documento = await tarefa.promise
  const paginas = []

  try {
    for (let numero = 1; numero <= documento.numPages; numero += 1) {
      const pagina = await documento.getPage(numero)
      const conteudo = await pagina.getTextContent()

      paginas.push(linhasDoPdf(conteudo.items))
    }
  } finally {
    tarefa.destroy()
  }

  return paginas.join('\n')
}

/** Se o arquivo parece um PDF (pelo tipo ou, sem tipo, pelo nome). */
export function ehPdf(arquivo) {
  return (
    arquivo?.type === 'application/pdf' ||
    (!arquivo?.type && /\.pdf$/i.test(arquivo?.name ?? ''))
  )
}

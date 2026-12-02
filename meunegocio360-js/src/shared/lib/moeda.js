// Moeda em reais (RNF-FE-28, RNF-033): tudo por *string*, sem `Number`/`float`, para não haver erro
// de arredondamento. A API recebe e devolve o preço como decimal em texto com ponto ("1234.50").

const agruparMilhar = (inteiro) => inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const semZerosAEsquerda = (digitos) => digitos.replace(/^0+(?=\d)/, '')

/**
 * Máscara de digitação: dígitos com ponto de milhar, vírgula decimal e até 2 casas. Mantém um `-`
 * inicial (para o formulário poder dizer que o preço não pode ser negativo) e descarta o resto
 * (letras, "R$", espaços). Ex.: "1234,5" -> "1.234,5"; ",5" -> "0,5".
 */
export function mascaraMoeda(valor = '') {
  const texto = String(valor).replace(/[^\d,-]/g, '')
  const negativo = texto.startsWith('-')
  const [inteiroBruto, ...resto] = texto.replace(/-/g, '').split(',')
  const temVirgula = resto.length > 0
  const inteiro = semZerosAEsquerda(inteiroBruto) || (temVirgula ? '0' : '')
  const decimais = resto.join('').slice(0, 2)
  return `${negativo ? '-' : ''}${agruparMilhar(inteiro)}${temVirgula ? `,${decimais}` : ''}`
}

/**
 * Texto COLADO no formato da API ("89.90", "R$ 1234.5": um único ponto, 1 ou 2 casas, sem
 * vírgula) -> mesmo valor em pt-BR ("89,90"); qualquer outro texto -> `null` (a máscara normal
 * cuida). Só vale para colagem: ao digitar, "1.23" é parte de "1.234" e não um decimal.
 */
export function colagemDecimal(texto = '') {
  const m = /^\s*(-?)\s*(?:R\$)?\s*(\d+)\.(\d{1,2})\s*$/.exec(String(texto))
  return m ? `${m[1]}${m[2]},${m[3]}` : null
}

/** "1.234,5" -> "1234.50" (decimal em texto, 2 casas); texto sem dígitos -> "". */
export function paraDecimal(valor = '') {
  const texto = String(valor).trim()
  const negativo = texto.startsWith('-')
  const [inteiroBruto = '', decimaisBrutos = ''] = texto
    .replace(/[^\d,]/g, '')
    .split(',')
  if (!inteiroBruto && !decimaisBrutos) return ''
  const inteiro = semZerosAEsquerda(inteiroBruto) || '0'
  const decimais = `${decimaisBrutos}00`.slice(0, 2)
  const zero = inteiro === '0' && decimais === '00'
  return `${negativo && !zero ? '-' : ''}${inteiro}.${decimais}` // "-0,00" é zero, sem sinal
}

/** "1234.50" (da API) -> "R$ 1.234,50"; sem valor -> "—". */
export function formatarBRL(decimal) {
  if (decimal === null || decimal === undefined || decimal === '') return '—'
  const texto = String(decimal)
  const negativo = texto.startsWith('-')
  const [inteiro = '0', decimais = ''] = texto.replace('-', '').split('.')
  return `${negativo ? '-' : ''}R$ ${agruparMilhar(semZerosAEsquerda(inteiro) || '0')},${`${decimais}00`.slice(0, 2)}`
}

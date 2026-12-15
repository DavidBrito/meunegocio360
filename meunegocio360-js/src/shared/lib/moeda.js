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

// --- Aritmética de vendas (RF-FE-007): inteiros com BigInt, nunca `Number`/`float` -------------
// Quantidade em milésimos (3 casas) e preço em centavos (2 casas), como o servidor (RF-BE-007,
// RN-04): total da linha = quantidade x preço, arredondado a 2 casas com *half-up*.

/**
 * Máscara de quantidade: dígitos com ponto de milhar, vírgula decimal e até 3 casas; descarta o
 * resto (letras, sinal). Ex.: "1234,5678" -> "1.234,567"; ",5" -> "0,5".
 */
export function mascaraQuantidade(valor = '') {
  const [inteiroBruto, ...resto] = String(valor)
    .replace(/[^\d,]/g, '')
    .split(',')
  const temVirgula = resto.length > 0
  const inteiro = semZerosAEsquerda(inteiroBruto) || (temVirgula ? '0' : '')
  const decimais = resto.join('').slice(0, 3)
  return `${agruparMilhar(inteiro)}${temVirgula ? `,${decimais}` : ''}`
}

/** "2,5" / "1.234,567" -> milésimos em BigInt (2500n); texto sem dígitos -> `null`. */
export function quantidadeParaMilesimos(texto = '') {
  const [inteiroBruto = '', decimaisBrutos = ''] = String(texto)
    .replace(/[^\d,]/g, '')
    .split(',')
  if (!inteiroBruto && !decimaisBrutos) return null
  return BigInt(`${inteiroBruto || '0'}${`${decimaisBrutos}000`.slice(0, 3)}`)
}

/** "2,5" -> "2.500" (decimal em texto para a API); texto sem dígitos -> "". */
export function quantidadeParaDecimal(texto = '') {
  const milesimos = quantidadeParaMilesimos(texto)
  if (milesimos === null) return ''
  const digitos = milesimos.toString().padStart(4, '0')
  return `${digitos.slice(0, -3)}.${digitos.slice(-3)}`
}

/** "2.500" (da API) -> "2,5" (texto do campo, sem zeros à direita). */
export function quantidadeDaApi(decimal = '') {
  const [inteiro = '0', decimais = ''] = String(decimal).split('.')
  const fracao = decimais.replace(/0+$/, '')
  return mascaraQuantidade(fracao ? `${inteiro},${fracao}` : inteiro)
}

/** "89,90" (campo de moeda) -> centavos em BigInt (8990n); sem dígitos -> `null`. */
export function precoParaCentavos(texto = '') {
  const decimal = paraDecimal(texto)
  return decimal === '' ? null : BigInt(decimal.replace('.', ''))
}

/** Quantidade (milésimos) x preço (centavos) -> centavos, *half-up*. Só para valores >= 0. */
export const totalLinhaCentavos = (milesimos, centavos) =>
  (milesimos * centavos + 500n) / 1000n

export const somarCentavos = (valores) => valores.reduce((a, b) => a + b, 0n)

/** 37475n -> "374.75" (decimal em texto, o formato de `formatarBRL` e da API). */
export function centavosParaDecimal(centavos) {
  const negativo = centavos < 0n
  const digitos = (negativo ? -centavos : centavos).toString().padStart(3, '0')
  return `${negativo ? '-' : ''}${digitos.slice(0, -2)}.${digitos.slice(-2)}`
}

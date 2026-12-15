import { z } from 'zod'
import {
  mascaraMoeda,
  paraDecimal,
  precoParaCentavos,
  quantidadeDaApi,
  quantidadeParaDecimal,
  quantidadeParaMilesimos,
  somarCentavos,
  totalLinhaCentavos,
} from '../../shared/lib/moeda.js'

export const MAX_ITENS = 100
export const MAX_OBSERVACAO = 500
export const MAX_PARCELAS = 12
const MAX_MILESIMOS = 999_999_999n // 999.999,999
const MAX_CENTAVOS = 999_999_999_999n // 9.999.999.999,99

/** Quantidade digitada ("2,5"): obrigatória, maior que zero, até 999.999,999 (RN-03). */
function validarQuantidade(valor, ctx) {
  const milesimos = quantidadeParaMilesimos(valor)
  if (milesimos === null || milesimos <= 0n) {
    ctx.addIssue({
      code: 'custom',
      message: 'Informe uma quantidade maior que zero.',
    })
  } else if (milesimos > MAX_MILESIMOS) {
    ctx.addIssue({
      code: 'custom',
      message: 'A quantidade máxima é 999.999,999.',
    })
  }
}

/** Preço digitado ("89,90"): obrigatório, maior ou igual a zero, até 9.999.999.999,99. */
function validarPreco(valor, ctx) {
  const centavos = precoParaCentavos(valor)
  if (centavos === null) {
    ctx.addIssue({ code: 'custom', message: 'Informe o preço.' })
  } else if (centavos < 0n) {
    ctx.addIssue({ code: 'custom', message: 'O preço não pode ser negativo.' })
  } else if (centavos > MAX_CENTAVOS) {
    ctx.addIssue({
      code: 'custom',
      message: 'O preço máximo é R$ 9.999.999.999,99.',
    })
  }
}

const linhaSchema = z.object({
  itemCatalogoId: z.string(),
  nome: z.string(),
  codigo: z.string(),
  tipo: z.string(),
  quantidade: z.string().superRefine(validarQuantidade),
  preco: z.string().superRefine(validarPreco),
})

// Espelha a validação do servidor, sem substituí-la (RNF-020, RNF-FE-20). Itens: 0 a 100; ao
// menos 1 só para CONFIRMAR (regra tratada na tela, não aqui, porque o rascunho pode não ter itens).
export const vendaSchema = z.object({
  cliente: z
    .object({ id: z.string(), nome: z.string(), documento: z.string() })
    .nullable()
    .refine(Boolean, 'Selecione o cliente.'),
  dataVenda: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe a data da venda.'),
  observacao: z
    .string()
    .max(MAX_OBSERVACAO, 'A observação deve ter no máximo 500 caracteres.'),
  itens: z
    .array(linhaSchema)
    .max(MAX_ITENS, 'Uma venda aceita no máximo 100 itens.'),
})

/** Parcelas e primeiro vencimento (RN-08): o vencimento não pode ser anterior à data da venda. */
export const confirmacaoSchema = (dataVenda) =>
  z.object({
    parcelas: z
      .string()
      .regex(/^([1-9]|1[0-2])$/, 'Escolha de 1 a 12 parcelas.'),
    primeiroVencimento: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe o primeiro vencimento.')
      .refine(
        (valor) => valor >= dataVenda,
        'O primeiro vencimento não pode ser anterior à data da venda.',
      ),
  })

export const cancelamentoSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(5, 'Informe o motivo (de 5 a 300 caracteres).')
    .max(300, 'O motivo deve ter no máximo 300 caracteres.'),
})

export const MAX_MOTIVO = 300

export const valoresIniciais = (dataVenda) => ({
  cliente: null,
  dataVenda,
  observacao: '',
  itens: [],
})

/** Item escolhido no `ItemCatalogoSelect` -> linha da tabela, com o preço do catálogo. */
export const linhaDoCatalogo = (item) => ({
  itemCatalogoId: item.id,
  nome: item.nome,
  codigo: item.codigo ?? '',
  tipo: item.tipo,
  quantidade: '1',
  preco: mascaraMoeda(String(item.preco).replace('.', ',')),
})

/** Venda da API -> valores do formulário ("2.500" vira "2,5"; "89.90" vira "89,90"). */
export const deVenda = (venda) => ({
  cliente: venda.cliente
    ? {
        id: venda.cliente.id,
        nome: venda.cliente.nome,
        documento: venda.cliente.documento,
      }
    : null,
  dataVenda: venda.dataVenda,
  observacao: venda.observacao ?? '',
  itens: venda.itens.map((item) => ({
    itemCatalogoId: item.itemCatalogoId,
    nome: item.nome,
    codigo: item.codigo ?? '',
    tipo: item.tipo,
    quantidade: quantidadeDaApi(item.quantidade),
    preco: mascaraMoeda(item.precoUnitario.replace('.', ',')),
  })),
})

/**
 * Valores do formulário -> corpo da API: quantidade ("2.500") e preço ("89.90") como decimais em
 * texto (RNF-FE-28, RNF-033). NENHUM total é enviado (RN-04).
 */
export const paraPayload = (valores) => ({
  clienteId: valores.cliente.id,
  dataVenda: valores.dataVenda,
  observacao: valores.observacao.trim() || null,
  itens: valores.itens.map((linha) => ({
    itemCatalogoId: linha.itemCatalogoId,
    quantidade: quantidadeParaDecimal(linha.quantidade),
    precoUnitario: paraDecimal(linha.preco),
  })),
})

/**
 * Prévia dos totais, DERIVADA dos valores do formulário a cada render (sem estado duplicado). Linha
 * ainda inválida vale `null` e não entra na soma. O servidor é a fonte da verdade depois de salvar.
 */
export function calcularTotais(itens = []) {
  const linhas = itens.map((linha) => {
    const milesimos = quantidadeParaMilesimos(linha.quantidade)
    const centavos = precoParaCentavos(linha.preco)
    if (milesimos === null || centavos === null) return null
    if (milesimos <= 0n || centavos < 0n) return null
    return totalLinhaCentavos(milesimos, centavos)
  })
  return { linhas, total: somarCentavos(linhas.filter((v) => v !== null)) }
}

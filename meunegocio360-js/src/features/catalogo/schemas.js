import { z } from 'zod'
import { mascaraMoeda, paraDecimal } from '../../shared/lib/moeda.js'
import { TIPOS_ITEM, UNIDADE_PADRAO } from './tipos.js'

const MSG_NOME = 'O nome deve ter entre 2 e 150 caracteres.'
const MSG_UNIDADE = 'A unidade deve ter de 1 a 6 letras ou números.'
const MAX_DIGITOS_INTEIROS = 10 // 9.999.999.999,99

/** Valida o preço digitado ("1.234,5") sem convertê-lo para número. */
function validarPreco(valor, ctx) {
  const texto = valor.trim()
  if (texto === '') {
    ctx.addIssue({ code: 'custom', message: 'Informe o preço.' })
    return
  }
  const decimal = paraDecimal(texto)
  if (decimal === '') {
    ctx.addIssue({ code: 'custom', message: 'Informe um preço válido.' })
    return
  }
  const [inteiro, centavos] = decimal.replace('-', '').split('.')
  const zero = /^0*$/.test(inteiro) && /^0*$/.test(centavos)
  if (decimal.startsWith('-') && !zero) {
    ctx.addIssue({ code: 'custom', message: 'O preço não pode ser negativo.' })
  } else if (inteiro.length > MAX_DIGITOS_INTEIROS) {
    ctx.addIssue({
      code: 'custom',
      message: 'O preço máximo é R$ 9.999.999.999,99.',
    })
  }
}

// Espelha a validação do servidor, sem substituí-la (RNF-020, RNF-FE-20).
export const itemSchema = z.object({
  tipo: z.enum(Object.values(TIPOS_ITEM), { error: 'Selecione o tipo.' }),
  codigo: z
    .string()
    .trim()
    .max(40, 'O código deve ter no máximo 40 caracteres.'),
  nome: z
    .string()
    .trim()
    .min(1, 'Informe o nome.')
    .min(2, MSG_NOME)
    .max(150, MSG_NOME),
  descricao: z
    .string()
    .trim()
    .max(500, 'A descrição deve ter no máximo 500 caracteres.'),
  categoriaId: z.string(),
  unidade: z
    .string()
    .trim()
    .min(1, 'Informe a unidade.')
    .max(6, MSG_UNIDADE)
    .regex(/^[\p{L}\p{N}]+$/u, MSG_UNIDADE),
  preco: z.string().superRefine(validarPreco),
})

export const VALORES_INICIAIS = {
  tipo: TIPOS_ITEM.PRODUTO,
  codigo: '',
  nome: '',
  descricao: '',
  categoriaId: '',
  unidade: UNIDADE_PADRAO.PRODUTO,
  preco: '',
}

/** Item da API -> valores do formulário (preço "89.90" vira "89,90"). */
export const deItem = (item) => ({
  tipo: item.tipo,
  codigo: item.codigo ?? '',
  nome: item.nome,
  descricao: item.descricao ?? '',
  categoriaId: item.categoria?.id ?? '',
  unidade: item.unidade,
  preco: mascaraMoeda(item.preco.replace('.', ',')),
})

/**
 * Valores do formulário -> corpo da API. O preço vai como decimal em texto com ponto
 * (RNF-FE-28, RNF-033). Não existe estoque mínimo aqui (fora do escopo do RF-FE-005).
 */
export const paraPayload = (valores) => ({
  tipo: valores.tipo,
  codigo: valores.codigo.trim() || null,
  nome: valores.nome.trim(),
  descricao: valores.descricao.trim() || null,
  unidade: valores.unidade.trim().toUpperCase(),
  preco: paraDecimal(valores.preco),
  categoriaId: valores.categoriaId || null,
})

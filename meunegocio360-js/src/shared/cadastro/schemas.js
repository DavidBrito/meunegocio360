import { z } from 'zod'
import {
  emailValido,
  mascaraDocumento,
  mascaraTelefone,
  somenteDigitos,
  TIPOS_PESSOA,
  validarCnpj,
  validarCpf,
  validarTelefone,
} from '../lib/documentos.js'

const MSG_NOME = 'O nome deve ter entre 2 e 150 caracteres.'

// Espelha a validação do servidor, sem substituí-la (RNF-020, RNF-FE-20).
export const pessoaSchema = z
  .object({
    tipoPessoa: z.enum(Object.values(TIPOS_PESSOA), {
      error: 'Selecione o tipo de pessoa.',
    }),
    nome: z
      .string()
      .trim()
      .min(1, 'Informe o nome.')
      .min(2, MSG_NOME)
      .max(150, MSG_NOME),
    documento: z.string().min(1, 'Informe o documento.'),
    email: z
      .string()
      .trim()
      .max(160, 'O e-mail deve ter no máximo 160 caracteres.')
      .refine((v) => v === '' || emailValido(v), 'Informe um e-mail válido.'),
    telefone: z
      .string()
      .refine(
        (v) => v === '' || validarTelefone(somenteDigitos(v)),
        'Informe um telefone válido com DDD.',
      ),
  })
  .superRefine((valores, ctx) => {
    const digitos = somenteDigitos(valores.documento)
    if (!digitos) return // "Informe o documento." já foi reportado
    const fisica = valores.tipoPessoa === TIPOS_PESSOA.FISICA
    const valido = fisica ? validarCpf(digitos) : validarCnpj(digitos)
    if (!valido) {
      ctx.addIssue({
        code: 'custom',
        path: ['documento'],
        message: fisica ? 'CPF inválido.' : 'CNPJ inválido.',
      })
    }
  })

export const VALORES_INICIAIS = {
  tipoPessoa: TIPOS_PESSOA.FISICA,
  nome: '',
  documento: '',
  email: '',
  telefone: '',
}

/** Registro da API (cliente ou fornecedor) -> valores do formulário (com máscara). */
export const dePessoa = (registro) => ({
  tipoPessoa: registro.tipoPessoa,
  nome: registro.nome,
  documento: mascaraDocumento(registro.tipoPessoa, registro.documento),
  email: registro.email ?? '',
  telefone: mascaraTelefone(registro.telefone ?? ''),
})

/** Valores do formulário -> corpo da API: documento e telefone só com dígitos (RNF-FE-28). */
export const paraPayload = (valores) => ({
  tipoPessoa: valores.tipoPessoa,
  nome: valores.nome.trim(),
  documento: somenteDigitos(valores.documento),
  email: valores.email.trim() || null,
  telefone: somenteDigitos(valores.telefone) || null,
})

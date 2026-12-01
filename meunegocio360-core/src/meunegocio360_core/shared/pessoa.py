"""Tipos comuns aos cadastros de pessoa (clientes, fornecedores), sem framework (RNF-010).

Cada entidade continua com a propria tabela, os proprios erros e as proprias rotas; aqui fica
so o que elas classificam e filtram exatamente igual. A validacao do corpo fica em
`shared.schemas.PessoaPayload`.
"""

from enum import StrEnum


class TipoPessoa(StrEnum):
    FISICA = "FISICA"  # documento = CPF (11 digitos)
    JURIDICA = "JURIDICA"  # documento = CNPJ (14 digitos)


class SituacaoFiltro(StrEnum):
    ATIVO = "ATIVO"
    INATIVO = "INATIVO"
    TODOS = "TODOS"

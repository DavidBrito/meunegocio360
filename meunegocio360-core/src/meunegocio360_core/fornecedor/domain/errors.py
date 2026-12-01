"""Erros de dominio do fornecedor (traduzidos para codigos estaveis na camada api, RNF-BE-15)."""


class FornecedorError(Exception):
    """Base dos erros de negocio do fornecedor."""


class SupplierNotFoundError(FornecedorError):
    """Fornecedor inexistente na empresa ativa (inclui fornecedores de outras empresas)."""


class SupplierDocumentDuplicateError(FornecedorError):
    """Documento ja cadastrado na empresa, em fornecedor ativo ou inativo (RN-02)."""


class SupplierHasHistoryError(FornecedorError):
    """Com vinculo (pedido de compra, conta a pagar) nao pode ser excluido, so inativado (RN-03)."""


class VersionConflictError(FornecedorError):
    """A `versao` enviada esta desatualizada (RNF-BE-28)."""

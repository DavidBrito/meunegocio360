"""Erros de dominio do catalogo (traduzidos para codigos estaveis na camada api, RNF-BE-15)."""


class CatalogoError(Exception):
    """Base dos erros de negocio do catalogo."""


class ItemNotFoundError(CatalogoError):
    """Item inexistente na empresa ativa (inclui itens de outras empresas)."""


class ItemCodeDuplicateError(CatalogoError):
    """Codigo ja usado por outro item da empresa (RN-04)."""


class ItemTypeImmutableError(CatalogoError):
    """Tentativa de mudar o `tipo` de um item ja criado (RN-02)."""


class ItemHasHistoryError(CatalogoError):
    """Item com vinculo (venda, compra) nao pode ser excluido, so inativado (RN-09)."""


class CategoryNotFoundError(CatalogoError):
    """Categoria inexistente na empresa ativa."""


class CategoryNameDuplicateError(CatalogoError):
    """Nome de categoria ja usado na empresa, sem distinguir caixa e acentos (RN-06)."""


class CategoryInvalidError(CatalogoError):
    """Categoria inexistente na empresa ou inativa no momento da associacao (RN-05)."""


class CategoryInUseError(CatalogoError):
    """Categoria com itens vinculados nao pode ser excluida (RN-06)."""

    def __init__(self, quantidade: int | None) -> None:
        super().__init__(quantidade)
        # None: a exclusao perdeu uma corrida para um cadastro (a FK do banco recusou).
        self.quantidade = quantidade


class VersionConflictError(CatalogoError):
    """A `versao` enviada esta desatualizada (RNF-BE-28)."""

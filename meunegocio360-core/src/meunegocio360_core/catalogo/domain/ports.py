"""Portas do dominio do catalogo (RNF-010)."""

from typing import Protocol, Self
from uuid import UUID

from meunegocio360_core.catalogo.domain.models import Categoria, FiltroItens, ItemCatalogo
from meunegocio360_core.shared.pessoa import SituacaoFiltro


class VerificadorVinculoItem(Protocol):
    """Ponto de extensao da exclusao de item (RN-09, RNF-097).

    Cada requisito que criar um vinculo com o item (vendas; compras, do servico Suprimentos)
    registra uma implementacao com `registrar_verificador_vinculo`, SEM alterar a feature
    `catalogo`. A implementacao NAO deve consultar tabelas de outra feature nem de outro
    servico: usa a interface publica da propria feature ou a API do servico (RNF-BE-05,
    RNF-090, RNF-092).
    """

    def existe_vinculo(self, item_id: UUID) -> bool: ...


class CategoriaRepository(Protocol):
    """Toda consulta e filtrada por `empresa_id` (RNF-096)."""

    def get(
        self,
        empresa_id: UUID,
        categoria_id: UUID,
        *,
        for_update: bool = False,
        for_share: bool = False,
    ) -> Categoria | None: ...
    def nome_exists(
        self, empresa_id: UUID, nome: str, *, excluding: UUID | None = None
    ) -> bool: ...
    def search(
        self,
        empresa_id: UUID,
        *,
        q: str | None,
        situacao: SituacaoFiltro,
        offset: int,
        limit: int,
        descending: bool,
    ) -> tuple[list[Categoria], int]: ...
    def add(self, categoria: Categoria) -> None: ...
    def save(self, categoria: Categoria) -> None: ...
    def delete(self, categoria: Categoria) -> None:
        """Exclui ja (flush). Se a FK do banco recusar, `CategoryInUseError(None)`."""


class ItemRepository(Protocol):
    """Toda consulta e filtrada por `empresa_id` (RNF-096)."""

    def get(
        self, empresa_id: UUID, item_id: UUID, *, for_update: bool = False
    ) -> ItemCatalogo | None: ...
    def codigo_exists(
        self, empresa_id: UUID, codigo: str, *, excluding: UUID | None = None
    ) -> bool: ...
    def contar_por_categoria(self, empresa_id: UUID, categoria_id: UUID) -> int: ...
    def search(
        self,
        empresa_id: UUID,
        filtro: FiltroItens,
        *,
        offset: int,
        limit: int,
        sort_field: str,
        descending: bool,
    ) -> tuple[list[ItemCatalogo], int]: ...
    def add(self, item: ItemCatalogo) -> None: ...
    def save(self, item: ItemCatalogo) -> None: ...
    def delete(self, item: ItemCatalogo) -> None: ...


class CatalogoUnitOfWork(Protocol):
    categorias: CategoriaRepository
    itens: ItemRepository

    def __enter__(self) -> Self: ...
    def __exit__(self, exc_type: object, exc: object, tb: object) -> None: ...
    def commit(self) -> None:
        """Confirma. Violacoes de restricoes do banco viram erros de dominio."""

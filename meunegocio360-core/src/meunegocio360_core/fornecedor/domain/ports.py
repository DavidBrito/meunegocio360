"""Portas do dominio do fornecedor (RNF-010)."""

from typing import Protocol, Self
from uuid import UUID

from meunegocio360_core.fornecedor.domain.models import Fornecedor
from meunegocio360_core.shared.pessoa import SituacaoFiltro


class VerificadorVinculoFornecedor(Protocol):
    """Ponto de extensao da exclusao (RN-04, RNF-097).

    Cada requisito que criar um vinculo com o fornecedor (compras, contas a pagar) registra
    uma implementacao com `registrar_verificador_vinculo`, SEM alterar a feature `fornecedor`.
    A implementacao NAO deve consultar tabelas de outra feature nem de outro servico: usa a
    interface publica da propria feature ou a API do servico (RNF-BE-05, RNF-090, RNF-092).
    """

    def existe_vinculo(self, fornecedor_id: UUID) -> bool: ...


class FornecedorRepository(Protocol):
    """Toda consulta e filtrada por `empresa_id` (RNF-096): nada vaza entre empresas."""

    def get(
        self, empresa_id: UUID, fornecedor_id: UUID, *, for_update: bool = False
    ) -> Fornecedor | None: ...
    def documento_exists(
        self, empresa_id: UUID, documento: str, *, excluding: UUID | None = None
    ) -> bool: ...
    def search(
        self,
        empresa_id: UUID,
        *,
        q: str | None,
        situacao: SituacaoFiltro,
        offset: int,
        limit: int,
        sort_field: str,
        descending: bool,
    ) -> tuple[list[Fornecedor], int]: ...
    def add(self, fornecedor: Fornecedor) -> None: ...
    def save(self, fornecedor: Fornecedor) -> None: ...
    def delete(self, fornecedor: Fornecedor) -> None: ...


class FornecedorUnitOfWork(Protocol):
    fornecedores: FornecedorRepository

    def __enter__(self) -> Self: ...
    def __exit__(self, exc_type: object, exc: object, tb: object) -> None: ...
    def commit(self) -> None:
        """Confirma. Violacoes de unicidade do banco viram erros de dominio."""

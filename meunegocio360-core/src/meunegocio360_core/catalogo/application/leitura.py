"""Porta de leitura do catalogo para as demais features (RNF-BE-05), somente leitura.

Existe para que `venda` valide o item e guarde o *snapshot* (RF-BE-007, RN-05) sem tocar no
repositorio nem nos modelos desta feature. Nao altera nenhuma regra do catalogo.
"""

from collections.abc import Callable
from dataclasses import dataclass
from decimal import Decimal
from uuid import UUID

from meunegocio360_core.catalogo.domain.ports import CatalogoUnitOfWork


@dataclass(frozen=True, slots=True)
class SnapshotItem:
    """Dados do item no momento da leitura (preco, nome, unidade...)."""

    id: UUID
    codigo: str | None
    nome: str
    tipo: str
    unidade: str
    preco: Decimal


class LeituraItens:
    def __init__(self, uow_factory: Callable[[], CatalogoUnitOfWork]) -> None:
        self._uow_factory = uow_factory

    def obter_item_ativo(self, empresa_id: UUID, item_id: UUID) -> SnapshotItem | None:
        """O item somente se existir na empresa e estiver ativo; senao `None`."""
        with self._uow_factory() as uow:
            item = uow.itens.get(empresa_id, item_id)
        if item is None or not item.ativo:
            return None
        return SnapshotItem(
            id=item.id,
            codigo=item.codigo,
            nome=item.nome,
            tipo=item.tipo.value,
            unidade=item.unidade,
            preco=item.preco,
        )

"""Porta de leitura do cliente para as demais features (RNF-BE-05), somente leitura.

Existe para que `venda` valide e exiba o cliente sem tocar no repositorio nem nos modelos
desta feature. Nao altera nenhuma regra do cadastro.
"""

from collections.abc import Callable, Collection
from dataclasses import dataclass
from uuid import UUID

from meunegocio360_core.cliente.domain.ports import ClienteUnitOfWork


@dataclass(frozen=True, slots=True)
class ClienteResumo:
    id: UUID
    nome: str
    documento: str
    ativo: bool


class LeituraClientes:
    def __init__(self, uow_factory: Callable[[], ClienteUnitOfWork]) -> None:
        self._uow_factory = uow_factory

    def obter_resumo(self, empresa_id: UUID, cliente_id: UUID) -> ClienteResumo | None:
        """O cliente (ativo ou inativo) da empresa, ou `None` se nao existir nela."""
        return self.obter_resumos(empresa_id, [cliente_id]).get(cliente_id)

    def obter_resumos(
        self, empresa_id: UUID, cliente_ids: Collection[UUID]
    ) -> dict[UUID, ClienteResumo]:
        with self._uow_factory() as uow:
            clientes = uow.clientes.get_many(empresa_id, set(cliente_ids))
        return {c.id: ClienteResumo(c.id, c.nome, c.documento, c.ativo) for c in clientes}

    def obter_ativo(self, empresa_id: UUID, cliente_id: UUID) -> ClienteResumo | None:
        """O cliente somente se estiver ativo na empresa."""
        resumo = self.obter_resumo(empresa_id, cliente_id)
        return resumo if resumo is not None and resumo.ativo else None

    def ids_por_nome(self, empresa_id: UUID, texto: str) -> list[UUID]:
        with self._uow_factory() as uow:
            return uow.clientes.ids_por_nome(empresa_id, texto)

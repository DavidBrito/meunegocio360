"""Verificadores de vinculo (RN-13): cliente/item usado em QUALQUER venda nao e excluido.

Leem so as tabelas da propria feature `venda`; sao registrados nas features `cliente` e
`catalogo` pelos pontos de extensao delas, sem alterar o codigo delas (RNF-097).
"""

from uuid import UUID

from sqlalchemy import exists, select
from sqlalchemy.orm import Session, sessionmaker

from meunegocio360_core.venda.infra.models import ItemVendaModel, VendaModel


class VerificadorVinculoClienteVenda:
    def __init__(self, session_factory: sessionmaker[Session]) -> None:
        self._session_factory = session_factory

    def existe_vinculo(self, cliente_id: UUID) -> bool:
        with self._session_factory() as session:
            return bool(session.scalar(select(exists().where(VendaModel.cliente_id == cliente_id))))


class VerificadorVinculoItemVenda:
    def __init__(self, session_factory: sessionmaker[Session]) -> None:
        self._session_factory = session_factory

    def existe_vinculo(self, item_id: UUID) -> bool:
        with self._session_factory() as session:
            return bool(
                session.scalar(select(exists().where(ItemVendaModel.item_catalogo_id == item_id)))
            )

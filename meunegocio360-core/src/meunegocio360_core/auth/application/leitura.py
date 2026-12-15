"""Porta de leitura de usuarios para as demais features (RNF-BE-05), somente leitura."""

from collections.abc import Callable, Collection
from uuid import UUID

from meunegocio360_core.auth.domain.ports import UnitOfWork


class LeituraUsuarios:
    def __init__(self, uow_factory: Callable[[], UnitOfWork]) -> None:
        self._uow_factory = uow_factory

    def nomes_de_usuarios(self, usuario_ids: Collection[UUID]) -> dict[UUID, str]:
        """Nome de cada usuario (para exibir quem confirmou/cancelou); nunca e-mail nem hash."""
        with self._uow_factory() as uow:
            return uow.usuarios.nomes_por_id(set(usuario_ids))

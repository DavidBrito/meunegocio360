"""Porta de leitura da empresa para as demais features (RNF-BE-05), somente leitura."""

from collections.abc import Callable
from uuid import UUID

from meunegocio360_core.empresa.domain.ports import EmpresaUnitOfWork


class LeituraEmpresa:
    def __init__(self, uow_factory: Callable[[], EmpresaUnitOfWork]) -> None:
        self._uow_factory = uow_factory

    def fuso_horario(self, empresa_id: UUID) -> str | None:
        """Fuso (IANA) da empresa, ou `None` se ela nao existir. Base das datas de negocio."""
        with self._uow_factory() as uow:
            empresa = uow.empresas.get_by_id(empresa_id)
        return empresa.fuso_horario if empresa else None

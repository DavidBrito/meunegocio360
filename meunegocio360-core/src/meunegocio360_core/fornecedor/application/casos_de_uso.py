"""Casos de uso do fornecedor (RN-01 a RN-04; RN-01 herda regras do RF-BE-003).

Transacoes na camada application (RNF-BE-04).
"""

from collections.abc import Callable, Sequence
from uuid import UUID, uuid4

from meunegocio360_core.fornecedor.domain.errors import (
    SupplierDocumentDuplicateError,
    SupplierHasHistoryError,
    SupplierNotFoundError,
    VersionConflictError,
)
from meunegocio360_core.fornecedor.domain.models import DadosFornecedor, Fornecedor
from meunegocio360_core.fornecedor.domain.ports import (
    FornecedorUnitOfWork,
    VerificadorVinculoFornecedor,
)
from meunegocio360_core.shared.clock import Clock
from meunegocio360_core.shared.pessoa import SituacaoFiltro

UowFactory = Callable[[], FornecedorUnitOfWork]


class ListarFornecedores:
    def __init__(self, uow_factory: UowFactory) -> None:
        self._uow_factory = uow_factory

    def execute(
        self,
        empresa_id: UUID,
        *,
        q: str | None,
        situacao: SituacaoFiltro,
        offset: int,
        limit: int,
        sort_field: str,
        descending: bool,
    ) -> tuple[list[Fornecedor], int]:
        with self._uow_factory() as uow:
            return uow.fornecedores.search(
                empresa_id,
                q=q,
                situacao=situacao,
                offset=offset,
                limit=limit,
                sort_field=sort_field,
                descending=descending,
            )


class ObterFornecedor:
    def __init__(self, uow_factory: UowFactory) -> None:
        self._uow_factory = uow_factory

    def execute(self, empresa_id: UUID, fornecedor_id: UUID) -> Fornecedor:
        with self._uow_factory() as uow:
            fornecedor = uow.fornecedores.get(empresa_id, fornecedor_id)
        if fornecedor is None:
            raise SupplierNotFoundError
        return fornecedor


class CadastrarFornecedor:
    def __init__(self, uow_factory: UowFactory, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._clock = clock

    def execute(self, empresa_id: UUID, dados: DadosFornecedor) -> Fornecedor:
        agora = self._clock.now()
        with self._uow_factory() as uow:
            if uow.fornecedores.documento_exists(empresa_id, dados.documento):
                raise SupplierDocumentDuplicateError
            fornecedor = Fornecedor(
                id=uuid4(),
                empresa_id=empresa_id,
                tipo_pessoa=dados.tipo_pessoa,
                nome=dados.nome,
                documento=dados.documento,
                email=dados.email,
                telefone=dados.telefone,
                ativo=True,
                criado_em=agora,
                atualizado_em=agora,
                versao=0,
            )
            uow.fornecedores.add(fornecedor)
            # Corrida entre cadastros simultaneos: o banco decide (restricao traduzida no commit).
            uow.commit()
        return fornecedor


class AtualizarFornecedor:
    def __init__(self, uow_factory: UowFactory, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._clock = clock

    def execute(
        self, empresa_id: UUID, fornecedor_id: UUID, dados: DadosFornecedor, versao: int
    ) -> Fornecedor:
        agora = self._clock.now()
        with self._uow_factory() as uow:
            fornecedor = uow.fornecedores.get(empresa_id, fornecedor_id, for_update=True)
            if fornecedor is None:
                raise SupplierNotFoundError
            if fornecedor.versao != versao:
                raise VersionConflictError
            if uow.fornecedores.documento_exists(
                empresa_id, dados.documento, excluding=fornecedor.id
            ):
                raise SupplierDocumentDuplicateError
            fornecedor.atualizar(dados, agora)
            uow.fornecedores.save(fornecedor)
            uow.commit()
        return fornecedor


class AlterarSituacaoFornecedor:
    def __init__(self, uow_factory: UowFactory, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._clock = clock

    def execute(
        self, empresa_id: UUID, fornecedor_id: UUID, ativo: bool, versao: int
    ) -> Fornecedor:
        agora = self._clock.now()
        with self._uow_factory() as uow:
            fornecedor = uow.fornecedores.get(empresa_id, fornecedor_id, for_update=True)
            if fornecedor is None:
                raise SupplierNotFoundError
            # Idempotente (RF-BE-003 RN-07, via RN-01): repetir o pedido (mesmo com a versao ja
            # superada) nao muda nada nem incrementa a versao. A versao so e exigida quando ha
            # mudanca.
            if fornecedor.ativo == ativo:
                return fornecedor
            if fornecedor.versao != versao:
                raise VersionConflictError
            fornecedor.definir_situacao(ativo, agora)
            uow.fornecedores.save(fornecedor)
            uow.commit()
        return fornecedor


class ExcluirFornecedor:
    """Exclusao condicionada (RN-03/RN-04): consulta TODOS os verificadores registrados."""

    def __init__(
        self, uow_factory: UowFactory, verificadores: Sequence[VerificadorVinculoFornecedor]
    ) -> None:
        self._uow_factory = uow_factory
        self._verificadores = verificadores

    def execute(self, empresa_id: UUID, fornecedor_id: UUID) -> None:
        with self._uow_factory() as uow:
            fornecedor = uow.fornecedores.get(empresa_id, fornecedor_id, for_update=True)
            if fornecedor is None:
                raise SupplierNotFoundError
            if any(v.existe_vinculo(fornecedor.id) for v in self._verificadores):
                raise SupplierHasHistoryError
            uow.fornecedores.delete(fornecedor)
            uow.commit()

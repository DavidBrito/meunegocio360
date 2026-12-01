"""Casos de uso de categoria (RN-01, RN-06). Transacoes na camada application (RNF-BE-04)."""

from collections.abc import Callable
from uuid import UUID, uuid4

from meunegocio360_core.catalogo.domain.errors import (
    CategoryInUseError,
    CategoryNameDuplicateError,
    CategoryNotFoundError,
    VersionConflictError,
)
from meunegocio360_core.catalogo.domain.models import Categoria
from meunegocio360_core.catalogo.domain.ports import CatalogoUnitOfWork
from meunegocio360_core.shared.clock import Clock
from meunegocio360_core.shared.pessoa import SituacaoFiltro

UowFactory = Callable[[], CatalogoUnitOfWork]


class ListarCategorias:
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
        descending: bool,
    ) -> tuple[list[Categoria], int]:
        with self._uow_factory() as uow:
            return uow.categorias.search(
                empresa_id,
                q=q,
                situacao=situacao,
                offset=offset,
                limit=limit,
                descending=descending,
            )


class CadastrarCategoria:
    def __init__(self, uow_factory: UowFactory, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._clock = clock

    def execute(self, empresa_id: UUID, nome: str) -> Categoria:
        agora = self._clock.now()
        with self._uow_factory() as uow:
            # RN-06: a comparacao usa a collation ci_ai (sem caixa e sem acento).
            if uow.categorias.nome_exists(empresa_id, nome):
                raise CategoryNameDuplicateError
            categoria = Categoria(
                id=uuid4(),
                empresa_id=empresa_id,
                nome=nome,
                ativo=True,
                criado_em=agora,
                atualizado_em=agora,
                versao=0,
            )
            uow.categorias.add(categoria)
            # Corrida entre cadastros simultaneos: o banco decide (restricao traduzida).
            uow.commit()
        return categoria


class RenomearCategoria:
    def __init__(self, uow_factory: UowFactory, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._clock = clock

    def execute(self, empresa_id: UUID, categoria_id: UUID, nome: str, versao: int) -> Categoria:
        agora = self._clock.now()
        with self._uow_factory() as uow:
            categoria = uow.categorias.get(empresa_id, categoria_id, for_update=True)
            if categoria is None:
                raise CategoryNotFoundError
            if categoria.versao != versao:
                raise VersionConflictError
            if uow.categorias.nome_exists(empresa_id, nome, excluding=categoria.id):
                raise CategoryNameDuplicateError
            categoria.renomear(nome, agora)
            uow.categorias.save(categoria)
            uow.commit()
        return categoria


class AlterarSituacaoCategoria:
    """Inativar NAO altera os itens que usam a categoria (RN-05)."""

    def __init__(self, uow_factory: UowFactory, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._clock = clock

    def execute(self, empresa_id: UUID, categoria_id: UUID, ativo: bool, versao: int) -> Categoria:
        agora = self._clock.now()
        with self._uow_factory() as uow:
            categoria = uow.categorias.get(empresa_id, categoria_id, for_update=True)
            if categoria is None:
                raise CategoryNotFoundError
            # Idempotente (como clientes, D-132): repetir o pedido nao muda nada nem
            # incrementa a versao. A versao so e exigida quando ha mudanca.
            if categoria.ativo == ativo:
                return categoria
            if categoria.versao != versao:
                raise VersionConflictError
            categoria.definir_situacao(ativo, agora)
            uow.categorias.save(categoria)
            uow.commit()
        return categoria


class ExcluirCategoria:
    """Categoria com itens (ativos ou inativos) nao pode ser excluida (RN-06)."""

    def __init__(self, uow_factory: UowFactory) -> None:
        self._uow_factory = uow_factory

    def execute(self, empresa_id: UUID, categoria_id: UUID) -> None:
        with self._uow_factory() as uow:
            # FOR UPDATE: um cadastro de item que associe esta categoria trava a mesma linha
            # (FOR SHARE) e espera; depois dele, a contagem abaixo ja enxerga o item novo.
            categoria = uow.categorias.get(empresa_id, categoria_id, for_update=True)
            if categoria is None:
                raise CategoryNotFoundError
            quantidade = uow.itens.contar_por_categoria(empresa_id, categoria.id)
            if quantidade:
                raise CategoryInUseError(quantidade)
            uow.categorias.delete(categoria)
            uow.commit()

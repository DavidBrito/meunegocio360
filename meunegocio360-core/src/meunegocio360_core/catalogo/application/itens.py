"""Casos de uso do item de catalogo (RN-01 a RN-10). Transacoes na camada application."""

from collections.abc import Callable, Sequence
from uuid import UUID, uuid4

from meunegocio360_core.catalogo.domain.errors import (
    CategoryInvalidError,
    ItemCodeDuplicateError,
    ItemHasHistoryError,
    ItemNotFoundError,
    ItemTypeImmutableError,
    VersionConflictError,
)
from meunegocio360_core.catalogo.domain.models import (
    UNIDADE_PADRAO,
    CategoriaResumo,
    DadosItem,
    FiltroItens,
    ItemCatalogo,
)
from meunegocio360_core.catalogo.domain.ports import CatalogoUnitOfWork, VerificadorVinculoItem
from meunegocio360_core.shared.clock import Clock

UowFactory = Callable[[], CatalogoUnitOfWork]


def _categoria_para_associar(
    uow: CatalogoUnitOfWork, empresa_id: UUID, categoria_id: UUID
) -> CategoriaResumo:
    """RN-05: a categoria DEVE existir na empresa ativa e estar ativa ao ser associada.

    FOR SHARE: impede que a categoria seja excluida ou inativada ate o fim desta transacao.
    """
    categoria = uow.categorias.get(empresa_id, categoria_id, for_share=True)
    if categoria is None or not categoria.ativo:
        raise CategoryInvalidError
    return CategoriaResumo(id=categoria.id, nome=categoria.nome)


class ListarItens:
    def __init__(self, uow_factory: UowFactory) -> None:
        self._uow_factory = uow_factory

    def execute(
        self,
        empresa_id: UUID,
        filtro: FiltroItens,
        *,
        offset: int,
        limit: int,
        sort_field: str,
        descending: bool,
    ) -> tuple[list[ItemCatalogo], int]:
        with self._uow_factory() as uow:
            return uow.itens.search(
                empresa_id,
                filtro,
                offset=offset,
                limit=limit,
                sort_field=sort_field,
                descending=descending,
            )


class ObterItem:
    def __init__(self, uow_factory: UowFactory) -> None:
        self._uow_factory = uow_factory

    def execute(self, empresa_id: UUID, item_id: UUID) -> ItemCatalogo:
        with self._uow_factory() as uow:
            item = uow.itens.get(empresa_id, item_id)
        if item is None:
            raise ItemNotFoundError
        return item


class CadastrarItem:
    def __init__(self, uow_factory: UowFactory, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._clock = clock

    def execute(self, empresa_id: UUID, dados: DadosItem) -> ItemCatalogo:
        agora = self._clock.now()
        with self._uow_factory() as uow:
            if dados.codigo is not None and uow.itens.codigo_exists(empresa_id, dados.codigo):
                raise ItemCodeDuplicateError
            categoria = (
                _categoria_para_associar(uow, empresa_id, dados.categoria_id)
                if dados.categoria_id is not None
                else None
            )
            item = ItemCatalogo(
                id=uuid4(),
                empresa_id=empresa_id,
                tipo=dados.tipo,
                codigo=dados.codigo,
                nome=dados.nome,
                descricao=dados.descricao,
                unidade=dados.unidade or UNIDADE_PADRAO[dados.tipo],
                preco=dados.preco,
                categoria=categoria,
                ativo=True,
                criado_em=agora,
                atualizado_em=agora,
                versao=0,
            )
            uow.itens.add(item)
            # Corrida entre cadastros com o mesmo codigo: o banco decide (restricao traduzida).
            uow.commit()
        return item


class AtualizarItem:
    def __init__(self, uow_factory: UowFactory, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._clock = clock

    def execute(
        self, empresa_id: UUID, item_id: UUID, dados: DadosItem, versao: int
    ) -> ItemCatalogo:
        agora = self._clock.now()
        with self._uow_factory() as uow:
            item = uow.itens.get(empresa_id, item_id, for_update=True)
            if item is None:
                raise ItemNotFoundError
            if item.versao != versao:
                raise VersionConflictError
            if dados.tipo != item.tipo:
                raise ItemTypeImmutableError  # RN-02
            if dados.codigo is not None and uow.itens.codigo_exists(
                empresa_id, dados.codigo, excluding=item.id
            ):
                raise ItemCodeDuplicateError
            # RN-05 vale "no momento da associacao": so se valida quando a categoria MUDA. Um
            # item cuja categoria foi inativada depois continua editavel sem trocar de categoria.
            atual = item.categoria.id if item.categoria else None
            if dados.categoria_id == atual:
                categoria = item.categoria
            elif dados.categoria_id is None:
                categoria = None
            else:
                categoria = _categoria_para_associar(uow, empresa_id, dados.categoria_id)
            item.atualizar(dados, categoria, agora)
            uow.itens.save(item)
            uow.commit()
        return item


class AlterarSituacaoItem:
    def __init__(self, uow_factory: UowFactory, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._clock = clock

    def execute(self, empresa_id: UUID, item_id: UUID, ativo: bool, versao: int) -> ItemCatalogo:
        agora = self._clock.now()
        with self._uow_factory() as uow:
            item = uow.itens.get(empresa_id, item_id, for_update=True)
            if item is None:
                raise ItemNotFoundError
            # Idempotente (como clientes, D-132): repetir o pedido nao muda nada nem
            # incrementa a versao. A versao so e exigida quando ha mudanca.
            if item.ativo == ativo:
                return item
            if item.versao != versao:
                raise VersionConflictError
            item.definir_situacao(ativo, agora)
            uow.itens.save(item)
            uow.commit()
        return item


class ExcluirItem:
    """Exclusao condicionada (RN-09): consulta TODOS os verificadores registrados."""

    def __init__(
        self, uow_factory: UowFactory, verificadores: Sequence[VerificadorVinculoItem]
    ) -> None:
        self._uow_factory = uow_factory
        self._verificadores = verificadores

    def execute(self, empresa_id: UUID, item_id: UUID) -> None:
        with self._uow_factory() as uow:
            item = uow.itens.get(empresa_id, item_id, for_update=True)
            if item is None:
                raise ItemNotFoundError
            if any(v.existe_vinculo(item.id) for v in self._verificadores):
                raise ItemHasHistoryError
            uow.itens.delete(item)
            uow.commit()

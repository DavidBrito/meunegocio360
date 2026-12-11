"""Composicao das dependencias da feature catalogo."""

from meunegocio360_core.catalogo.application.categorias import (
    AlterarSituacaoCategoria,
    CadastrarCategoria,
    ExcluirCategoria,
    ListarCategorias,
    RenomearCategoria,
)
from meunegocio360_core.catalogo.application.itens import (
    AlterarSituacaoItem,
    AtualizarItem,
    CadastrarItem,
    ExcluirItem,
    ListarItens,
    ObterItem,
)
from meunegocio360_core.catalogo.application.leitura import LeituraItens
from meunegocio360_core.catalogo.application.vinculos import verificadores_registrados
from meunegocio360_core.catalogo.infra.repositories import SqlAlchemyCatalogoUnitOfWork
from meunegocio360_core.shared.clock import SystemClock
from meunegocio360_core.shared.db import get_session_factory


def uow_factory() -> SqlAlchemyCatalogoUnitOfWork:
    return SqlAlchemyCatalogoUnitOfWork(get_session_factory())


def get_listar_categorias() -> ListarCategorias:
    return ListarCategorias(uow_factory)


def get_cadastrar_categoria() -> CadastrarCategoria:
    return CadastrarCategoria(uow_factory, SystemClock())


def get_renomear_categoria() -> RenomearCategoria:
    return RenomearCategoria(uow_factory, SystemClock())


def get_alterar_situacao_categoria() -> AlterarSituacaoCategoria:
    return AlterarSituacaoCategoria(uow_factory, SystemClock())


def get_excluir_categoria() -> ExcluirCategoria:
    return ExcluirCategoria(uow_factory)


def get_listar_itens() -> ListarItens:
    return ListarItens(uow_factory)


def get_obter_item() -> ObterItem:
    return ObterItem(uow_factory)


def get_cadastrar_item() -> CadastrarItem:
    return CadastrarItem(uow_factory, SystemClock())


def get_atualizar_item() -> AtualizarItem:
    return AtualizarItem(uow_factory, SystemClock())


def get_alterar_situacao_item() -> AlterarSituacaoItem:
    return AlterarSituacaoItem(uow_factory, SystemClock())


def get_excluir_item() -> ExcluirItem:
    # Os verificadores sao lidos a cada chamada: quem registrar depois (vendas) tambem vale.
    return ExcluirItem(uow_factory, verificadores_registrados())


def get_leitura_itens() -> LeituraItens:
    """Porta de leitura exportada para as demais features (ex.: vendas)."""
    return LeituraItens(uow_factory)

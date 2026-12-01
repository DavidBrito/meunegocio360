"""Composicao das dependencias da feature fornecedor."""

from meunegocio360_core.fornecedor.application.casos_de_uso import (
    AlterarSituacaoFornecedor,
    AtualizarFornecedor,
    CadastrarFornecedor,
    ExcluirFornecedor,
    ListarFornecedores,
    ObterFornecedor,
)
from meunegocio360_core.fornecedor.application.vinculos import verificadores_registrados
from meunegocio360_core.fornecedor.infra.repositories import SqlAlchemyFornecedorUnitOfWork
from meunegocio360_core.shared.clock import SystemClock
from meunegocio360_core.shared.db import get_session_factory


def uow_factory() -> SqlAlchemyFornecedorUnitOfWork:
    return SqlAlchemyFornecedorUnitOfWork(get_session_factory())


def get_listar_fornecedores() -> ListarFornecedores:
    return ListarFornecedores(uow_factory)


def get_obter_fornecedor() -> ObterFornecedor:
    return ObterFornecedor(uow_factory)


def get_cadastrar_fornecedor() -> CadastrarFornecedor:
    return CadastrarFornecedor(uow_factory, SystemClock())


def get_atualizar_fornecedor() -> AtualizarFornecedor:
    return AtualizarFornecedor(uow_factory, SystemClock())


def get_alterar_situacao_fornecedor() -> AlterarSituacaoFornecedor:
    return AlterarSituacaoFornecedor(uow_factory, SystemClock())


def get_excluir_fornecedor() -> ExcluirFornecedor:
    # Os verificadores sao lidos a cada chamada: quem registrar depois (compras, contas a
    # pagar) tambem vale.
    return ExcluirFornecedor(uow_factory, verificadores_registrados())

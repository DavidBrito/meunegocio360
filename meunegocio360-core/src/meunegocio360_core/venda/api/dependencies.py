"""Composicao das dependencias da feature venda."""

from functools import lru_cache

from meunegocio360_core.auth import get_leitura_usuarios
from meunegocio360_core.catalogo import get_leitura_itens
from meunegocio360_core.catalogo import registrar_verificador_vinculo as registrar_vinculo_item
from meunegocio360_core.cliente import get_leitura_clientes
from meunegocio360_core.cliente import registrar_verificador_vinculo as registrar_vinculo_cliente
from meunegocio360_core.empresa import get_leitura_empresa
from meunegocio360_core.shared.clock import SystemClock
from meunegocio360_core.shared.db import get_session_factory
from meunegocio360_core.venda.application.casos_de_uso import (
    AtualizarVenda,
    CancelarVenda,
    ConfirmarVenda,
    CriarVenda,
    ExcluirVenda,
    ListarVendas,
    MontadorDeDetalhe,
    ObterVenda,
)
from meunegocio360_core.venda.application.contas import contas_receber_registradas
from meunegocio360_core.venda.infra.leituras import (
    ClientesDaVendaAdapter,
    FusoDaEmpresaAdapter,
    ItensDaVendaAdapter,
    UsuariosDaVendaAdapter,
)
from meunegocio360_core.venda.infra.repositories import SqlAlchemyVendaUnitOfWork
from meunegocio360_core.venda.infra.vinculos import (
    VerificadorVinculoClienteVenda,
    VerificadorVinculoItemVenda,
)

_vinculos_registrados = False


def registrar_vinculos() -> None:
    """Registra, uma unica vez por processo, os verificadores de vinculo (RN-13).

    `create_app` pode rodar mais de uma vez no mesmo processo; sem a guarda, o mesmo
    verificador seria duplicado na lista global das features `cliente` e `catalogo`.
    """
    global _vinculos_registrados  # noqa: PLW0603 - guarda de idempotencia do processo
    if _vinculos_registrados:
        return
    registrar_vinculo_cliente(VerificadorVinculoClienteVenda(get_session_factory()))
    registrar_vinculo_item(VerificadorVinculoItemVenda(get_session_factory()))
    _vinculos_registrados = True


def uow_factory() -> SqlAlchemyVendaUnitOfWork:
    return SqlAlchemyVendaUnitOfWork(get_session_factory())


@lru_cache
def _clientes() -> ClientesDaVendaAdapter:
    return ClientesDaVendaAdapter(get_leitura_clientes())


@lru_cache
def _itens() -> ItensDaVendaAdapter:
    return ItensDaVendaAdapter(get_leitura_itens())


@lru_cache
def _usuarios() -> UsuariosDaVendaAdapter:
    return UsuariosDaVendaAdapter(get_leitura_usuarios())


@lru_cache
def _fuso() -> FusoDaEmpresaAdapter:
    return FusoDaEmpresaAdapter(get_leitura_empresa())


def _detalhe() -> MontadorDeDetalhe:
    # As contas sao lidas a cada chamada: quem registrar depois (RF-BE-008) tambem vale.
    return MontadorDeDetalhe(uow_factory, _clientes(), _usuarios(), contas_receber_registradas)


def get_listar_vendas() -> ListarVendas:
    return ListarVendas(uow_factory, _clientes())


def get_obter_venda() -> ObterVenda:
    return ObterVenda(uow_factory, _detalhe())


def get_criar_venda() -> CriarVenda:
    return CriarVenda(uow_factory, SystemClock(), _clientes(), _itens(), _fuso(), _detalhe())


def get_atualizar_venda() -> AtualizarVenda:
    return AtualizarVenda(uow_factory, SystemClock(), _clientes(), _itens(), _fuso(), _detalhe())


def get_excluir_venda() -> ExcluirVenda:
    return ExcluirVenda(uow_factory)


def get_confirmar_venda() -> ConfirmarVenda:
    return ConfirmarVenda(
        uow_factory,
        SystemClock(),
        _clientes(),
        _itens(),
        contas_receber_registradas,
        _detalhe(),
    )


def get_cancelar_venda() -> CancelarVenda:
    return CancelarVenda(uow_factory, SystemClock(), contas_receber_registradas, _detalhe())

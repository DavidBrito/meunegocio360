"""Portas do dominio da venda (RNF-010)."""

from collections.abc import Collection, Sequence
from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from typing import Protocol, Self
from uuid import UUID

from meunegocio360_core.venda.domain.calculo import Parcela
from meunegocio360_core.venda.domain.models import (
    ContaReceberResumo,
    FiltroVendas,
    HistoricoVenda,
    Venda,
)


class Transacao(Protocol):
    """Transacao da venda, opaca para o dominio (RNF-BE-04).

    A infra passa a `Session` do UoW da venda a quem precisar gravar na MESMA transacao
    (ex.: a implementacao de `ContasReceberDaVenda`), garantindo a atomicidade da confirmacao
    e do cancelamento (RN-07, RN-10). Quem implementa a porta sabe qual e o tipo concreto.
    """


class ContasReceberDaVenda(Protocol):
    """Ponto de extensao das contas a receber (RN-08, RN-10), implementado pelo RF-BE-008.

    Como os verificadores de vinculo, e uma lista de implementacoes registradas com
    `registrar_contas_receber`. `gerar` e `cancelar` rodam na `Transacao` da venda: se
    falharem, nada da confirmacao/cancelamento e gravado.
    """

    def gerar(
        self,
        transacao: Transacao,
        venda: Venda,
        parcelas: Sequence[Parcela],
        usuario_id: UUID,
        agora: datetime,
    ) -> None: ...

    def cancelar(
        self, transacao: Transacao, venda: Venda, usuario_id: UUID, agora: datetime
    ) -> None:
        """Cancela as contas em aberto; com conta paga, lanca `SaleHasPaidReceivablesError`."""

    def resumir(self, empresa_id: UUID, venda_id: UUID) -> list[ContaReceberResumo]: ...


@dataclass(frozen=True, slots=True)
class ClienteDaVenda:
    id: UUID
    nome: str
    documento: str
    ativo: bool


@dataclass(frozen=True, slots=True)
class ItemParaVenda:
    """Item do catalogo ativo, lido para o *snapshot* (RN-05)."""

    id: UUID
    codigo: str | None
    nome: str
    tipo: str
    unidade: str
    preco: Decimal


class ClientesDaVenda(Protocol):
    """Leitura de clientes pela interface publica da feature `cliente` (RNF-BE-05)."""

    def obter_ativo(self, empresa_id: UUID, cliente_id: UUID) -> ClienteDaVenda | None: ...
    def obter_varios(
        self, empresa_id: UUID, cliente_ids: Collection[UUID]
    ) -> dict[UUID, ClienteDaVenda]: ...
    def ids_por_nome(self, empresa_id: UUID, texto: str) -> list[UUID]: ...


class ItensDaVenda(Protocol):
    """Leitura de itens pela interface publica da feature `catalogo` (RNF-BE-05)."""

    def obter_ativo(self, empresa_id: UUID, item_id: UUID) -> ItemParaVenda | None: ...


class UsuariosDaVenda(Protocol):
    def nomes(self, usuario_ids: Collection[UUID]) -> dict[UUID, str]: ...


class FusoDaEmpresa(Protocol):
    def fuso_horario(self, empresa_id: UUID) -> str: ...


class VendaRepository(Protocol):
    """Toda consulta e filtrada por `empresa_id` (RNF-096): nada vaza entre empresas."""

    def get(
        self, empresa_id: UUID, venda_id: UUID, *, for_update: bool = False
    ) -> Venda | None: ...
    def search(
        self,
        empresa_id: UUID,
        filtro: FiltroVendas,
        *,
        offset: int,
        limit: int,
        sort_field: str,
        descending: bool,
    ) -> tuple[list[Venda], int]:
        """Vendas SEM os itens (a listagem nao os usa)."""
        ...

    def add(self, venda: Venda) -> None: ...
    def save(self, venda: Venda) -> None:
        """Grava os campos da venda (nao os itens) e aplica o controle otimista."""
        ...

    def substituir_itens(self, venda: Venda) -> None:
        """Apaga e regrava TODAS as linhas da venda a partir de `venda.itens`."""
        ...

    def delete(self, venda: Venda) -> None: ...


class AuditoriaDaVenda(Protocol):
    def registrar(
        self,
        empresa_id: UUID,
        venda_id: UUID,
        acao: str,
        usuario_id: UUID,
        agora: datetime,
        detalhe: str | None = None,
    ) -> None: ...
    def historico(self, empresa_id: UUID, venda_id: UUID) -> list[HistoricoVenda]: ...


class NumeracaoDaVenda(Protocol):
    def proximo_numero(self, empresa_id: UUID) -> int:
        """Incremento atomico por empresa (RN-09); vale na transacao do UoW."""


class VendaUnitOfWork(Protocol):
    vendas: VendaRepository
    auditoria: AuditoriaDaVenda
    numeracao: NumeracaoDaVenda

    @property
    def transacao(self) -> Transacao: ...

    def __enter__(self) -> Self: ...
    def __exit__(self, exc_type: object, exc: object, tb: object) -> None: ...
    def commit(self) -> None:
        """Confirma. Violacoes de restricoes do banco viram erros de dominio."""

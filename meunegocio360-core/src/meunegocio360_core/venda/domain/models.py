"""Entidades de dominio da venda (sem dependencia de framework, RNF-010)."""

from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from enum import StrEnum
from uuid import UUID

from meunegocio360_core.venda.domain.calculo import MILESIMO, total_da_venda, total_do_item
from meunegocio360_core.venda.domain.errors import (
    SaleInvalidStatusError,
    SaleTotalZeroError,
    SaleWithoutItemsError,
)


class StatusVenda(StrEnum):
    RASCUNHO = "RASCUNHO"
    CONFIRMADA = "CONFIRMADA"
    CANCELADA = "CANCELADA"


@dataclass(slots=True)
class DadosItemVenda:
    """Linha ja validada: *snapshot* do catalogo (RN-05) mais quantidade e preco praticado."""

    item_catalogo_id: UUID
    codigo: str | None
    nome: str
    tipo: str
    unidade: str
    quantidade: Decimal
    preco_unitario: Decimal


@dataclass(slots=True)
class ItemVenda:
    id: UUID
    item_catalogo_id: UUID
    ordem: int
    codigo: str | None
    nome: str
    tipo: str
    unidade: str
    quantidade: Decimal
    preco_unitario: Decimal
    total: Decimal


@dataclass(slots=True)
class Venda:
    id: UUID
    empresa_id: UUID
    cliente_id: UUID
    numero: int | None
    status: StatusVenda
    data_venda: date
    observacao: str | None
    itens: list[ItemVenda]
    total: Decimal
    confirmada_em: datetime | None
    confirmada_por: UUID | None
    cancelada_em: datetime | None
    cancelada_por: UUID | None
    motivo_cancelamento: str | None
    criado_em: datetime
    atualizado_em: datetime
    versao: int

    def exigir_status(self, esperado: StatusVenda) -> None:
        """RN-06: so a transicao/operacao permitida no status atual."""
        if self.status != esperado:
            raise SaleInvalidStatusError

    def substituir(
        self,
        *,
        cliente_id: UUID,
        data_venda: date,
        observacao: str | None,
        itens: list[ItemVenda],
        agora: datetime,
    ) -> None:
        """Edicao do rascunho com substituicao completa dos itens (recalcula o total)."""
        self.exigir_status(StatusVenda.RASCUNHO)
        self.cliente_id = cliente_id
        self.data_venda = data_venda
        self.observacao = observacao
        self.itens = itens
        self.total = total_da_venda([i.total for i in itens])
        self.atualizado_em = agora

    def validar_confirmacao(self) -> None:
        """RN-06 e RN-07: status, ao menos 1 item e total maior que zero."""
        self.exigir_status(StatusVenda.RASCUNHO)
        if not self.itens:
            raise SaleWithoutItemsError
        if self.total <= 0:
            raise SaleTotalZeroError

    def confirmar(self, numero: int, usuario_id: UUID, agora: datetime) -> None:
        self.validar_confirmacao()
        self.numero = numero
        self.status = StatusVenda.CONFIRMADA
        self.confirmada_em = agora
        self.confirmada_por = usuario_id
        self.atualizado_em = agora

    def cancelar(self, motivo: str, usuario_id: UUID, agora: datetime) -> None:
        self.exigir_status(StatusVenda.CONFIRMADA)
        self.status = StatusVenda.CANCELADA
        self.cancelada_em = agora
        self.cancelada_por = usuario_id
        self.motivo_cancelamento = motivo
        self.atualizado_em = agora


def montar_item(item_id: UUID, ordem: int, dados: DadosItemVenda) -> ItemVenda:
    """Cria a linha calculando o total (RN-04): quantidade a 3 casas, total a 2 (HALF_UP)."""
    quantidade = dados.quantidade.quantize(MILESIMO)
    return ItemVenda(
        id=item_id,
        item_catalogo_id=dados.item_catalogo_id,
        ordem=ordem,
        codigo=dados.codigo,
        nome=dados.nome,
        tipo=dados.tipo,
        unidade=dados.unidade,
        quantidade=quantidade,
        preco_unitario=dados.preco_unitario,
        total=total_do_item(quantidade, dados.preco_unitario),
    )


@dataclass(frozen=True, slots=True)
class FiltroVendas:
    """Filtros da listagem, combinados com E (RN-14). `numero` e `cliente_ids` formam o `q`."""

    status: StatusVenda | None
    cliente_id: UUID | None
    de: date | None
    ate: date | None
    q_informado: bool
    q_numero: int | None  # `q` numerico: casa o numero da venda (igual)
    q_cliente_ids: tuple[UUID, ...]  # clientes cujo nome contem `q`


@dataclass(frozen=True, slots=True)
class HistoricoVenda:
    acao: str
    usuario_id: UUID
    ocorrido_em: datetime
    detalhe: str | None


@dataclass(frozen=True, slots=True)
class ContaReceberResumo:
    """Resumo de uma conta a receber da venda (nunca dados de pagamento)."""

    id: UUID
    parcela: int
    total_parcelas: int
    valor: Decimal
    vencimento: date

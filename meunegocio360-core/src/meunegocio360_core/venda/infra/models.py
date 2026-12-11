"""Modelos SQLAlchemy da venda. Nunca expostos na API (RNF-BE-02)."""

from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Date,
    ForeignKeyConstraint,
    Index,
    Integer,
    Numeric,
    SmallInteger,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from meunegocio360_core.shared.db import Base, UtcDateTime


def _versao_a_partir_de_zero(atual: int | None) -> int:
    # Controle otimista (RNF-BE-28). O contrato comeca em 0 (e vai a 1 na primeira edicao).
    return 0 if atual is None else atual + 1


class VendaModel(Base):
    __tablename__ = "venda"
    __table_args__ = (
        ForeignKeyConstraint(["empresa_id"], ["empresa.id"], name="fk_venda_empresa"),
        ForeignKeyConstraint(["cliente_id"], ["cliente.id"], name="fk_venda_cliente"),
        ForeignKeyConstraint(["confirmada_por"], ["usuario.id"], name="fk_venda_confirmada_por"),
        ForeignKeyConstraint(["cancelada_por"], ["usuario.id"], name="fk_venda_cancelada_por"),
        UniqueConstraint("empresa_id", "numero", name="uk_venda_empresa_numero"),
        UniqueConstraint("id", "empresa_id", name="uk_venda_id_empresa"),
        CheckConstraint(
            "status IN ('RASCUNHO', 'CONFIRMADA', 'CANCELADA')", name="ck_venda_status"
        ),
        CheckConstraint("total >= 0", name="ck_venda_total"),
        CheckConstraint(
            "status = 'RASCUNHO' OR (numero IS NOT NULL AND confirmada_em IS NOT NULL)",
            name="ck_venda_confirmacao",
        ),
        CheckConstraint(
            "status <> 'CANCELADA' OR (cancelada_em IS NOT NULL AND cancelada_por IS NOT NULL "
            "AND motivo_cancelamento IS NOT NULL)",
            name="ck_venda_cancelamento",
        ),
        Index("idx_venda_empresa_status_data", "empresa_id", "status", "data_venda"),
        Index("idx_venda_empresa_cliente", "empresa_id", "cliente_id"),
        Index("idx_venda_empresa_data", "empresa_id", "data_venda"),
        Index("idx_venda_cliente", "cliente_id"),
    )

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True)
    empresa_id: Mapped[UUID] = mapped_column(Uuid)
    cliente_id: Mapped[UUID] = mapped_column(Uuid)
    numero: Mapped[int | None] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(10))
    data_venda: Mapped[date] = mapped_column(Date)
    observacao: Mapped[str | None] = mapped_column(String(500))
    total: Mapped[Decimal] = mapped_column(Numeric(12, 2), server_default="0")
    confirmada_em: Mapped[datetime | None] = mapped_column(UtcDateTime)
    confirmada_por: Mapped[UUID | None] = mapped_column(Uuid)
    cancelada_em: Mapped[datetime | None] = mapped_column(UtcDateTime)
    cancelada_por: Mapped[UUID | None] = mapped_column(Uuid)
    motivo_cancelamento: Mapped[str | None] = mapped_column(String(300))
    criado_em: Mapped[datetime] = mapped_column(UtcDateTime)
    atualizado_em: Mapped[datetime] = mapped_column(UtcDateTime)
    versao: Mapped[int] = mapped_column(BigInteger)

    __mapper_args__ = {
        "version_id_col": versao,
        "version_id_generator": _versao_a_partir_de_zero,
    }

    def __repr__(self) -> str:
        return f"VendaModel(id={self.id})"


class ItemVendaModel(Base):
    __tablename__ = "item_venda"
    __table_args__ = (
        ForeignKeyConstraint(["empresa_id"], ["empresa.id"], name="fk_item_venda_empresa"),
        ForeignKeyConstraint(
            ["venda_id", "empresa_id"],
            ["venda.id", "venda.empresa_id"],
            name="fk_item_venda_venda",
            ondelete="CASCADE",
        ),
        ForeignKeyConstraint(
            ["item_catalogo_id"], ["item_catalogo.id"], name="fk_item_venda_item_catalogo"
        ),
        CheckConstraint("tipo IN ('PRODUTO', 'SERVICO')", name="ck_item_venda_tipo"),
        CheckConstraint("quantidade > 0", name="ck_item_venda_quantidade"),
        CheckConstraint("preco_unitario >= 0", name="ck_item_venda_preco_unitario"),
        CheckConstraint("total >= 0", name="ck_item_venda_total"),
        Index("idx_item_venda_venda", "empresa_id", "venda_id", "ordem"),
        Index("idx_item_venda_item_catalogo", "item_catalogo_id"),
    )

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True)
    empresa_id: Mapped[UUID] = mapped_column(Uuid)
    venda_id: Mapped[UUID] = mapped_column(Uuid)
    item_catalogo_id: Mapped[UUID] = mapped_column(Uuid)
    ordem: Mapped[int] = mapped_column(SmallInteger)
    codigo: Mapped[str | None] = mapped_column(String(40))
    nome: Mapped[str] = mapped_column(String(150))
    tipo: Mapped[str] = mapped_column(String(10))
    unidade: Mapped[str] = mapped_column(String(6))
    quantidade: Mapped[Decimal] = mapped_column(Numeric(9, 3))
    preco_unitario: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    total: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    criado_em: Mapped[datetime] = mapped_column(UtcDateTime)
    atualizado_em: Mapped[datetime] = mapped_column(UtcDateTime)
    versao: Mapped[int] = mapped_column(BigInteger)

    __mapper_args__ = {
        "version_id_col": versao,
        "version_id_generator": _versao_a_partir_de_zero,
    }

    def __repr__(self) -> str:
        return f"ItemVendaModel(id={self.id})"

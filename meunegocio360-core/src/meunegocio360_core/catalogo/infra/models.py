"""Modelos SQLAlchemy do catalogo. Nunca expostos na API (RNF-BE-02)."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    ForeignKeyConstraint,
    Index,
    Numeric,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from meunegocio360_core.shared.db import Base, UtcDateTime


def _versao_a_partir_de_zero(atual: int | None) -> int:
    # Controle otimista (RNF-BE-28). O contrato comeca em 0 (e vai a 1 na primeira edicao).
    return 0 if atual is None else atual + 1


class CategoriaModel(Base):
    __tablename__ = "categoria"
    __table_args__ = (
        ForeignKeyConstraint(["empresa_id"], ["empresa.id"], name="fk_categoria_empresa"),
        # `ci_ai`: "Informática" e "informatica" sao o MESMO nome (RN-06, ADR 0006).
        UniqueConstraint("empresa_id", "nome", name="uk_categoria_empresa_nome"),
        # Alvo da FK composta do item: a categoria tem de ser da MESMA empresa (RNF-096).
        UniqueConstraint("id", "empresa_id", name="uk_categoria_id_empresa"),
    )

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True)
    empresa_id: Mapped[UUID] = mapped_column(Uuid)
    nome: Mapped[str] = mapped_column(String(80, collation="ci_ai"))
    ativo: Mapped[bool] = mapped_column(Boolean, server_default="true")
    criado_em: Mapped[datetime] = mapped_column(UtcDateTime)
    atualizado_em: Mapped[datetime] = mapped_column(UtcDateTime)
    versao: Mapped[int] = mapped_column(BigInteger)

    __mapper_args__ = {
        "version_id_col": versao,
        "version_id_generator": _versao_a_partir_de_zero,
    }

    def __repr__(self) -> str:
        return f"CategoriaModel(id={self.id})"


class ItemCatalogoModel(Base):
    __tablename__ = "item_catalogo"
    __table_args__ = (
        ForeignKeyConstraint(["empresa_id"], ["empresa.id"], name="fk_item_catalogo_empresa"),
        # RESTRICT (padrao): excluir categoria com itens falha no banco, nunca em cascata.
        # Composta com a empresa: o banco impede apontar para categoria de outra empresa.
        ForeignKeyConstraint(
            ["categoria_id", "empresa_id"],
            ["categoria.id", "categoria.empresa_id"],
            name="fk_item_catalogo_categoria",
        ),
        # Varios NULL sao aceitos: o codigo so e unico quando informado (RN-04).
        UniqueConstraint("empresa_id", "codigo", name="uk_item_catalogo_empresa_codigo"),
        CheckConstraint("tipo IN ('PRODUTO', 'SERVICO')", name="ck_item_catalogo_tipo"),
        CheckConstraint("preco >= 0", name="ck_item_catalogo_preco"),
        CheckConstraint("estoque_minimo >= 0", name="ck_item_catalogo_estoque_minimo"),
        Index("idx_item_catalogo_empresa_tipo_ativo", "empresa_id", "tipo", "ativo"),
        Index("idx_item_catalogo_empresa_nome", "empresa_id", "nome"),
        Index("idx_item_catalogo_categoria", "categoria_id"),
    )

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True)
    empresa_id: Mapped[UUID] = mapped_column(Uuid)
    categoria_id: Mapped[UUID | None] = mapped_column(Uuid)
    tipo: Mapped[str] = mapped_column(String(10))
    # `ci_ai`: "MSE-01" e "mse-01" sao o MESMO codigo (unicidade e busca sem caixa/acento).
    codigo: Mapped[str | None] = mapped_column(String(40, collation="ci_ai"))
    nome: Mapped[str] = mapped_column(String(150, collation="ci_ai"))
    descricao: Mapped[str | None] = mapped_column(String(500))
    unidade: Mapped[str] = mapped_column(String(6))
    preco: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    # RN-07: existe no banco para o Suprimentos, mas NAO entra no dominio nem nos DTOs. Fica
    # mapeada aqui so para o metadata (alembic check); o valor vem do padrao do banco.
    estoque_minimo: Mapped[Decimal] = mapped_column(Numeric(15, 3), server_default="0")
    ativo: Mapped[bool] = mapped_column(Boolean, server_default="true")
    criado_em: Mapped[datetime] = mapped_column(UtcDateTime)
    atualizado_em: Mapped[datetime] = mapped_column(UtcDateTime)
    versao: Mapped[int] = mapped_column(BigInteger)

    __mapper_args__ = {
        "version_id_col": versao,
        "version_id_generator": _versao_a_partir_de_zero,
    }

    def __repr__(self) -> str:
        return f"ItemCatalogoModel(id={self.id})"

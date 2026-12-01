"""criar tabelas categoria e item_catalogo (RF-BE-005, V7)

Um so catalogo para produtos e servicos, distinguidos por `tipo` (RN-02). `estoque_minimo`
existe para o Suprimentos, mas nao e exposto na API nesta fase (RN-07). A unicidade do nome
da categoria usa a collation `ci_ai` (sem caixa e sem acento), criada na revisao 0005; a
checagem no PostgreSQL 16 confirmou que o UNIQUE recusa "informatica" contra "Informática".

Revision ID: 0007
Revises: 0006
"""

import sqlalchemy as sa
from alembic import op

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "categoria",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("empresa_id", sa.Uuid(), nullable=False),
        sa.Column("nome", sa.String(80, collation="ci_ai"), nullable=False),
        sa.Column("ativo", sa.Boolean(), server_default="true", nullable=False),
        sa.Column("criado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("atualizado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("versao", sa.BigInteger(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_categoria"),
        sa.ForeignKeyConstraint(["empresa_id"], ["empresa.id"], name="fk_categoria_empresa"),
        sa.UniqueConstraint("empresa_id", "nome", name="uk_categoria_empresa_nome"),
    )
    op.create_table(
        "item_catalogo",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("empresa_id", sa.Uuid(), nullable=False),
        sa.Column("categoria_id", sa.Uuid(), nullable=True),
        sa.Column("tipo", sa.String(10), nullable=False),
        sa.Column("codigo", sa.String(40), nullable=True),
        sa.Column("nome", sa.String(150, collation="ci_ai"), nullable=False),
        sa.Column("descricao", sa.String(500), nullable=True),
        sa.Column("unidade", sa.String(6), nullable=False),
        sa.Column("preco", sa.Numeric(12, 2), nullable=False),
        sa.Column("estoque_minimo", sa.Numeric(15, 3), server_default="0", nullable=False),
        sa.Column("ativo", sa.Boolean(), server_default="true", nullable=False),
        sa.Column("criado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("atualizado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("versao", sa.BigInteger(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_item_catalogo"),
        sa.ForeignKeyConstraint(["empresa_id"], ["empresa.id"], name="fk_item_catalogo_empresa"),
        # RESTRICT (padrao): categoria com itens nunca e excluida em cascata (RN-06).
        sa.ForeignKeyConstraint(
            ["categoria_id"], ["categoria.id"], name="fk_item_catalogo_categoria"
        ),
        # Varios NULL sao aceitos: o codigo so e unico quando informado (RN-04, ADR 0002).
        sa.UniqueConstraint("empresa_id", "codigo", name="uk_item_catalogo_empresa_codigo"),
        sa.CheckConstraint("tipo IN ('PRODUTO', 'SERVICO')", name="ck_item_catalogo_tipo"),
        sa.CheckConstraint("preco >= 0", name="ck_item_catalogo_preco"),
        sa.CheckConstraint("estoque_minimo >= 0", name="ck_item_catalogo_estoque_minimo"),
    )
    op.create_index(
        "idx_item_catalogo_empresa_tipo_ativo", "item_catalogo", ["empresa_id", "tipo", "ativo"]
    )
    op.create_index("idx_item_catalogo_empresa_nome", "item_catalogo", ["empresa_id", "nome"])
    op.create_index("idx_item_catalogo_categoria", "item_catalogo", ["categoria_id"])


def downgrade() -> None:
    op.drop_index("idx_item_catalogo_categoria", table_name="item_catalogo")
    op.drop_index("idx_item_catalogo_empresa_nome", table_name="item_catalogo")
    op.drop_index("idx_item_catalogo_empresa_tipo_ativo", table_name="item_catalogo")
    op.drop_table("item_catalogo")
    op.drop_table("categoria")

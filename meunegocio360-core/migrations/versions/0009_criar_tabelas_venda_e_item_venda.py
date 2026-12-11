"""criar tabelas venda e item_venda (RF-BE-007, V9)

`venda` guarda o rascunho, a confirmacao e o cancelamento; `numero` so existe apos a
confirmacao (UNIQUE por empresa; o PostgreSQL aceita varios NULL). `item_venda` guarda o
*snapshot* do item do catalogo (RN-05) e e excluida em cascata junto com o rascunho. As FKs
de `item_venda` para `venda` sao compostas com `empresa_id`: o banco impede misturar empresas.

Revision ID: 0009
Revises: 0008
"""

import sqlalchemy as sa
from alembic import op

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "venda",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("empresa_id", sa.Uuid(), nullable=False),
        sa.Column("cliente_id", sa.Uuid(), nullable=False),
        sa.Column("numero", sa.Integer(), nullable=True),
        sa.Column("status", sa.String(10), nullable=False),
        sa.Column("data_venda", sa.Date(), nullable=False),
        sa.Column("observacao", sa.String(500), nullable=True),
        sa.Column("total", sa.Numeric(12, 2), server_default="0", nullable=False),
        sa.Column("confirmada_em", sa.DateTime(timezone=True), nullable=True),
        sa.Column("confirmada_por", sa.Uuid(), nullable=True),
        sa.Column("cancelada_em", sa.DateTime(timezone=True), nullable=True),
        sa.Column("cancelada_por", sa.Uuid(), nullable=True),
        sa.Column("motivo_cancelamento", sa.String(300), nullable=True),
        sa.Column("criado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("atualizado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("versao", sa.BigInteger(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_venda"),
        sa.ForeignKeyConstraint(["empresa_id"], ["empresa.id"], name="fk_venda_empresa"),
        sa.ForeignKeyConstraint(["cliente_id"], ["cliente.id"], name="fk_venda_cliente"),
        sa.ForeignKeyConstraint(["confirmada_por"], ["usuario.id"], name="fk_venda_confirmada_por"),
        sa.ForeignKeyConstraint(["cancelada_por"], ["usuario.id"], name="fk_venda_cancelada_por"),
        sa.UniqueConstraint("empresa_id", "numero", name="uk_venda_empresa_numero"),
        # Alvo da FK composta de item_venda: o item tem de ser da MESMA empresa (RNF-096).
        sa.UniqueConstraint("id", "empresa_id", name="uk_venda_id_empresa"),
        sa.CheckConstraint(
            "status IN ('RASCUNHO', 'CONFIRMADA', 'CANCELADA')", name="ck_venda_status"
        ),
        sa.CheckConstraint("total >= 0", name="ck_venda_total"),
        sa.CheckConstraint(
            "status = 'RASCUNHO' OR (numero IS NOT NULL AND confirmada_em IS NOT NULL)",
            name="ck_venda_confirmacao",
        ),
        sa.CheckConstraint(
            "status <> 'CANCELADA' OR (cancelada_em IS NOT NULL AND cancelada_por IS NOT NULL "
            "AND motivo_cancelamento IS NOT NULL)",
            name="ck_venda_cancelamento",
        ),
    )
    op.create_index(
        "idx_venda_empresa_status_data", "venda", ["empresa_id", "status", "data_venda"]
    )
    op.create_index("idx_venda_empresa_cliente", "venda", ["empresa_id", "cliente_id"])
    op.create_index("idx_venda_empresa_data", "venda", ["empresa_id", "data_venda"])
    # Os verificadores de vinculo consultam so pelo id do cliente.
    op.create_index("idx_venda_cliente", "venda", ["cliente_id"])

    op.create_table(
        "item_venda",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("empresa_id", sa.Uuid(), nullable=False),
        sa.Column("venda_id", sa.Uuid(), nullable=False),
        sa.Column("item_catalogo_id", sa.Uuid(), nullable=False),
        sa.Column("ordem", sa.SmallInteger(), nullable=False),
        sa.Column("codigo", sa.String(40), nullable=True),
        sa.Column("nome", sa.String(150), nullable=False),
        sa.Column("tipo", sa.String(10), nullable=False),
        sa.Column("unidade", sa.String(6), nullable=False),
        sa.Column("quantidade", sa.Numeric(9, 3), nullable=False),
        sa.Column("preco_unitario", sa.Numeric(12, 2), nullable=False),
        sa.Column("total", sa.Numeric(12, 2), nullable=False),
        sa.Column("criado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("atualizado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("versao", sa.BigInteger(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_item_venda"),
        sa.ForeignKeyConstraint(["empresa_id"], ["empresa.id"], name="fk_item_venda_empresa"),
        # So rascunhos sao excluidos: o cascade remove os itens junto (RN-06).
        sa.ForeignKeyConstraint(
            ["venda_id", "empresa_id"],
            ["venda.id", "venda.empresa_id"],
            name="fk_item_venda_venda",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["item_catalogo_id"], ["item_catalogo.id"], name="fk_item_venda_item_catalogo"
        ),
        sa.CheckConstraint("tipo IN ('PRODUTO', 'SERVICO')", name="ck_item_venda_tipo"),
        sa.CheckConstraint("quantidade > 0", name="ck_item_venda_quantidade"),
        sa.CheckConstraint("preco_unitario >= 0", name="ck_item_venda_preco_unitario"),
        sa.CheckConstraint("total >= 0", name="ck_item_venda_total"),
    )
    op.create_index("idx_item_venda_venda", "item_venda", ["empresa_id", "venda_id", "ordem"])
    op.create_index("idx_item_venda_item_catalogo", "item_venda", ["item_catalogo_id"])


def downgrade() -> None:
    op.drop_index("idx_item_venda_item_catalogo", table_name="item_venda")
    op.drop_index("idx_item_venda_venda", table_name="item_venda")
    op.drop_table("item_venda")
    op.drop_index("idx_venda_cliente", table_name="venda")
    op.drop_index("idx_venda_empresa_data", table_name="venda")
    op.drop_index("idx_venda_empresa_cliente", table_name="venda")
    op.drop_index("idx_venda_empresa_status_data", table_name="venda")
    op.drop_table("venda")

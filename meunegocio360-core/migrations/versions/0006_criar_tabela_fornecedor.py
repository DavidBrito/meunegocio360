"""criar tabela fornecedor (RF-BE-004, V6)

Mesmas colunas e restricoes de `cliente` (RF-BE-003), sem chave estrangeira nem unicidade
cruzada com ela: sao cadastros independentes (o mesmo CNPJ pode ser cliente e fornecedor).
Reaproveita a collation `ci_ai` e a funcao `f_unaccent` criadas na revisao 0005 (ADR 0006).

Revision ID: 0006
Revises: 0005
"""

import sqlalchemy as sa
from alembic import op

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "fornecedor",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("empresa_id", sa.Uuid(), nullable=False),
        sa.Column("tipo_pessoa", sa.String(10), nullable=False),
        sa.Column("nome", sa.String(150, collation="ci_ai"), nullable=False),
        sa.Column("documento", sa.String(14), nullable=False),
        sa.Column("email", sa.String(160), nullable=True),
        sa.Column("telefone", sa.String(11), nullable=True),
        sa.Column("ativo", sa.Boolean(), server_default="true", nullable=False),
        sa.Column("criado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("atualizado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("versao", sa.BigInteger(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_fornecedor"),
        sa.ForeignKeyConstraint(["empresa_id"], ["empresa.id"], name="fk_fornecedor_empresa"),
        sa.UniqueConstraint("empresa_id", "documento", name="uk_fornecedor_empresa_documento"),
        sa.CheckConstraint(
            "tipo_pessoa IN ('FISICA', 'JURIDICA')", name="ck_fornecedor_tipo_pessoa"
        ),
        sa.CheckConstraint(
            "(tipo_pessoa = 'FISICA' AND documento ~ '^[0-9]{11}$') "
            "OR (tipo_pessoa = 'JURIDICA' AND documento ~ '^[0-9]{14}$')",
            name="ck_fornecedor_documento",
        ),
    )
    op.create_index("idx_fornecedor_empresa_nome", "fornecedor", ["empresa_id", "nome"])
    op.create_index("idx_fornecedor_empresa_ativo", "fornecedor", ["empresa_id", "ativo"])


def downgrade() -> None:
    op.drop_index("idx_fornecedor_empresa_ativo", table_name="fornecedor")
    op.drop_index("idx_fornecedor_empresa_nome", table_name="fornecedor")
    op.drop_table("fornecedor")

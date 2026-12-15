"""criar tabelas transversais contador_numeracao e registro_auditoria (RF-BE-007, V8)

`contador_numeracao`: numeracao sequencial por empresa e tipo (vendas e, depois, as demais
numeracoes financeiras), incrementada de forma atomica com INSERT ... ON CONFLICT DO UPDATE.

`registro_auditoria`: trilha append-only reutilizada pelos requisitos financeiros. Sem
`atualizado_em` e `versao` (excecao justificada ao RNF-BE-22: a tabela nunca e alterada). O
banco reforca a imutabilidade com um *trigger* que rejeita UPDATE e DELETE.

Revision ID: 0008
Revises: 0007
"""

import sqlalchemy as sa
from alembic import op

revision = "0008"
down_revision = "0007"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "contador_numeracao",
        sa.Column("empresa_id", sa.Uuid(), nullable=False),
        sa.Column("tipo", sa.String(20), nullable=False),
        sa.Column("ultimo_numero", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("empresa_id", "tipo", name="pk_contador_numeracao"),
        sa.ForeignKeyConstraint(
            ["empresa_id"], ["empresa.id"], name="fk_contador_numeracao_empresa"
        ),
        sa.CheckConstraint("ultimo_numero >= 0", name="ck_contador_numeracao_ultimo_numero"),
    )
    op.create_table(
        "registro_auditoria",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("empresa_id", sa.Uuid(), nullable=False),
        sa.Column("entidade", sa.String(30), nullable=False),
        sa.Column("entidade_id", sa.Uuid(), nullable=False),
        sa.Column("acao", sa.String(40), nullable=False),
        sa.Column("usuario_id", sa.Uuid(), nullable=False),
        sa.Column("ocorrido_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("detalhe", sa.String(300), nullable=True),
        sa.PrimaryKeyConstraint("id", name="pk_registro_auditoria"),
        sa.ForeignKeyConstraint(
            ["empresa_id"], ["empresa.id"], name="fk_registro_auditoria_empresa"
        ),
        sa.ForeignKeyConstraint(
            ["usuario_id"], ["usuario.id"], name="fk_registro_auditoria_usuario"
        ),
    )
    op.create_index(
        "idx_registro_auditoria_entidade",
        "registro_auditoria",
        ["empresa_id", "entidade", "entidade_id", "ocorrido_em"],
    )
    op.execute(
        "CREATE FUNCTION registro_auditoria_imutavel() RETURNS trigger LANGUAGE plpgsql AS $$ "
        "BEGIN RAISE EXCEPTION 'registro_auditoria e append-only: % nao permitido', TG_OP; END; $$"
    )
    op.execute(
        "CREATE TRIGGER trg_registro_auditoria_imutavel BEFORE UPDATE OR DELETE "
        "ON registro_auditoria FOR EACH ROW EXECUTE FUNCTION registro_auditoria_imutavel()"
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER trg_registro_auditoria_imutavel ON registro_auditoria")
    op.execute("DROP FUNCTION registro_auditoria_imutavel()")
    op.drop_index("idx_registro_auditoria_entidade", table_name="registro_auditoria")
    op.drop_table("registro_auditoria")
    op.drop_table("contador_numeracao")

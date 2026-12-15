"""Numeracao sequencial por empresa e tipo, transversal (RF-BE-007, RN-09).

O incremento e atomico no banco (`INSERT ... ON CONFLICT DO UPDATE ... RETURNING`), nunca
leitura-e-soma em memoria. A linha do contador fica travada ate o fim da transacao do
chamador: confirmacoes concorrentes se serializam e um rollback nao deixa lacuna.
"""

from uuid import UUID

from sqlalchemy import CheckConstraint, ForeignKeyConstraint, Integer, String, Uuid
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Mapped, Session, mapped_column

from meunegocio360_core.shared.db import Base


class ContadorNumeracaoModel(Base):
    __tablename__ = "contador_numeracao"
    __table_args__ = (
        ForeignKeyConstraint(["empresa_id"], ["empresa.id"], name="fk_contador_numeracao_empresa"),
        CheckConstraint("ultimo_numero >= 0", name="ck_contador_numeracao_ultimo_numero"),
    )

    empresa_id: Mapped[UUID] = mapped_column(Uuid, primary_key=True)
    tipo: Mapped[str] = mapped_column(String(20), primary_key=True)
    ultimo_numero: Mapped[int] = mapped_column(Integer)

    def __repr__(self) -> str:
        return f"ContadorNumeracaoModel(empresa_id={self.empresa_id}, tipo={self.tipo})"


def proximo_numero(session: Session, empresa_id: UUID, tipo: str) -> int:
    """Reserva e devolve o proximo numero (1, 2, 3...) do `tipo` na empresa."""
    tabela = ContadorNumeracaoModel.__table__
    statement = insert(tabela).values(empresa_id=empresa_id, tipo=tipo, ultimo_numero=1)
    statement = statement.on_conflict_do_update(
        index_elements=[tabela.c.empresa_id, tabela.c.tipo],
        set_={"ultimo_numero": tabela.c.ultimo_numero + 1},
    ).returning(tabela.c.ultimo_numero)
    return int(session.execute(statement).scalar_one())

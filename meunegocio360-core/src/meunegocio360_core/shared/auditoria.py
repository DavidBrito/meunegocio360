"""Trilha de auditoria append-only, transversal aos requisitos financeiros (RF-BE-007, RN-12).

A aplicacao so insere e le; o banco rejeita UPDATE e DELETE por *trigger*. O `detalhe` e um
texto curto (ex.: o motivo) e NUNCA leva dados pessoais (RNF-025). As funcoes recebem a
`Session` da transacao do chamador, para que a auditoria seja atomica com a operacao.
"""

from dataclasses import dataclass
from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import ForeignKeyConstraint, Index, String, Uuid, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from meunegocio360_core.shared.db import Base, UtcDateTime


class RegistroAuditoriaModel(Base):
    __tablename__ = "registro_auditoria"
    __table_args__ = (
        ForeignKeyConstraint(["empresa_id"], ["empresa.id"], name="fk_registro_auditoria_empresa"),
        ForeignKeyConstraint(["usuario_id"], ["usuario.id"], name="fk_registro_auditoria_usuario"),
        Index(
            "idx_registro_auditoria_entidade",
            "empresa_id",
            "entidade",
            "entidade_id",
            "ocorrido_em",
        ),
    )

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True)
    empresa_id: Mapped[UUID] = mapped_column(Uuid)
    entidade: Mapped[str] = mapped_column(String(30))
    entidade_id: Mapped[UUID] = mapped_column(Uuid)
    acao: Mapped[str] = mapped_column(String(40))
    usuario_id: Mapped[UUID] = mapped_column(Uuid)
    ocorrido_em: Mapped[datetime] = mapped_column(UtcDateTime)
    detalhe: Mapped[str | None] = mapped_column(String(300))

    def __repr__(self) -> str:
        return f"RegistroAuditoriaModel(id={self.id})"


@dataclass(frozen=True, slots=True)
class RegistroAuditoria:
    acao: str
    usuario_id: UUID
    ocorrido_em: datetime
    detalhe: str | None


def registrar(
    session: Session,
    *,
    empresa_id: UUID,
    entidade: str,
    entidade_id: UUID,
    acao: str,
    usuario_id: UUID,
    agora: datetime,
    detalhe: str | None = None,
) -> None:
    """Insere um registro na transacao de `session` (o commit e de quem chama)."""
    session.add(
        RegistroAuditoriaModel(
            id=uuid4(),
            empresa_id=empresa_id,
            entidade=entidade,
            entidade_id=entidade_id,
            acao=acao,
            usuario_id=usuario_id,
            ocorrido_em=agora,
            detalhe=detalhe,
        )
    )
    session.flush()


def listar(
    session: Session, *, empresa_id: UUID, entidade: str, entidade_id: UUID
) -> list[RegistroAuditoria]:
    """Historico da entidade em ordem cronologica."""
    statement = (
        select(RegistroAuditoriaModel)
        .where(
            RegistroAuditoriaModel.empresa_id == empresa_id,
            RegistroAuditoriaModel.entidade == entidade,
            RegistroAuditoriaModel.entidade_id == entidade_id,
        )
        .order_by(RegistroAuditoriaModel.ocorrido_em, RegistroAuditoriaModel.id)
    )
    return [
        RegistroAuditoria(m.acao, m.usuario_id, m.ocorrido_em, m.detalhe)
        for m in session.scalars(statement)
    ]

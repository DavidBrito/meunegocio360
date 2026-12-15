"""Resultados dos casos de uso da venda (dados prontos para a camada api)."""

from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from meunegocio360_core.venda.domain.models import ContaReceberResumo, Venda
from meunegocio360_core.venda.domain.ports import ClienteDaVenda


@dataclass(frozen=True, slots=True)
class UsuarioRef:
    id: UUID
    nome: str


@dataclass(frozen=True, slots=True)
class HistoricoDetalhe:
    acao: str
    usuario: str | None
    ocorrido_em: datetime
    detalhe: str | None


@dataclass(frozen=True, slots=True)
class VendaDetalhe:
    venda: Venda
    cliente: ClienteDaVenda | None
    confirmada_por: UsuarioRef | None
    cancelada_por: UsuarioRef | None
    contas_receber: list[ContaReceberResumo]
    historico: list[HistoricoDetalhe]


@dataclass(frozen=True, slots=True)
class VendaResumo:
    """Linha da listagem (sem itens)."""

    venda: Venda
    cliente: ClienteDaVenda | None

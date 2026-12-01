"""Entidades de dominio do catalogo (sem dependencia de framework, RNF-010).

Produtos e servicos coexistem no mesmo catalogo, distinguidos por `tipo` (RN-02). O
`estoque_minimo` existe so no banco (RN-07): nao faz parte do dominio desta fase.
"""

from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from enum import StrEnum
from uuid import UUID

from meunegocio360_core.shared.pessoa import SituacaoFiltro


class TipoItem(StrEnum):
    PRODUTO = "PRODUTO"
    SERVICO = "SERVICO"


# Unidade usada quando o cadastro nao informa uma (RN-04).
UNIDADE_PADRAO = {TipoItem.PRODUTO: "UN", TipoItem.SERVICO: "H"}


@dataclass(slots=True)
class Categoria:
    id: UUID
    empresa_id: UUID
    nome: str
    ativo: bool
    criado_em: datetime
    atualizado_em: datetime
    versao: int

    def renomear(self, nome: str, agora: datetime) -> None:
        self.nome = nome
        self.atualizado_em = agora

    def definir_situacao(self, ativo: bool, agora: datetime) -> None:
        self.ativo = ativo
        self.atualizado_em = agora


@dataclass(frozen=True, slots=True)
class CategoriaResumo:
    """Categoria como aparece dentro do item (`{id, nome}`)."""

    id: UUID
    nome: str


@dataclass(slots=True)
class DadosItem:
    """Campos editaveis do item, ja validados e normalizados na borda."""

    tipo: TipoItem
    codigo: str | None
    nome: str
    descricao: str | None
    unidade: str | None  # None = padrao do tipo
    preco: Decimal
    categoria_id: UUID | None


@dataclass(slots=True)
class ItemCatalogo:
    id: UUID
    empresa_id: UUID
    tipo: TipoItem
    codigo: str | None
    nome: str
    descricao: str | None
    unidade: str
    preco: Decimal
    categoria: CategoriaResumo | None
    ativo: bool
    criado_em: datetime
    atualizado_em: datetime
    versao: int

    def atualizar(
        self, dados: DadosItem, categoria: CategoriaResumo | None, agora: datetime
    ) -> None:
        """O `tipo` NAO muda (RN-02): quem chama ja conferiu que e o mesmo."""
        self.codigo = dados.codigo
        self.nome = dados.nome
        self.descricao = dados.descricao
        self.unidade = dados.unidade or UNIDADE_PADRAO[self.tipo]
        self.preco = dados.preco
        self.categoria = categoria
        self.atualizado_em = agora

    def definir_situacao(self, ativo: bool, agora: datetime) -> None:
        self.ativo = ativo
        self.atualizado_em = agora


@dataclass(frozen=True, slots=True)
class FiltroItens:
    """Filtros da listagem, combinados com E (RN-08, RN-10)."""

    q: str | None
    tipo: TipoItem | None
    categoria_id: UUID | None
    situacao: SituacaoFiltro

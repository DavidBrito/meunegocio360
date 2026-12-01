"""DTOs da API do catalogo (camelCase, RNF-BE-11). Entidades nunca expostas (RNF-BE-02).

Nenhum DTO le ou grava o `estoque_minimo` (RN-07).
"""

import re
from datetime import UTC, datetime
from decimal import Decimal
from typing import Annotated, Any
from uuid import UUID

from pydantic import Field, StringConstraints, WithJsonSchema, field_validator

from meunegocio360_core.catalogo.domain.models import (
    Categoria,
    CategoriaResumo,
    DadosItem,
    ItemCatalogo,
    TipoItem,
)
from meunegocio360_core.shared.schemas import CamelModel

PRECO_MAXIMO = Decimal("9999999999.99")
_DECIMAL_EM_TEXTO = re.compile(r"-?[0-9]+(\.[0-9]+)?")  # so digitos ASCII
_VERSAO = Field(ge=0, description="Versão lida (controle otimista, RNF-BE-28).")


def _vazio_para_none(valor: str | None) -> str | None:
    return valor or None


def _preco_texto(valor: Decimal) -> str:
    """Decimal em *string*, sempre com 2 casas (RNF-033): "89.90", nunca 89.9."""
    return f"{valor.quantize(Decimal('0.01'))}"


# ---------------------------------------------------------------- Categorias (RN-06)
class CategoriaPayload(CamelModel):
    nome: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=80)] = (
        Field(examples=["Informática"])
    )


class CategoriaAtualizacao(CategoriaPayload):
    versao: int = _VERSAO


class CategoriaResponse(CamelModel):
    id: UUID
    nome: str
    ativo: bool
    criado_em: datetime
    atualizado_em: datetime
    versao: int

    @classmethod
    def de(cls, categoria: Categoria) -> "CategoriaResponse":
        return cls(
            id=categoria.id,
            nome=categoria.nome,
            ativo=categoria.ativo,
            criado_em=categoria.criado_em.astimezone(UTC),  # sempre UTC (RNF-033)
            atualizado_em=categoria.atualizado_em.astimezone(UTC),
            versao=categoria.versao,
        )


# ---------------------------------------------------------------- Itens (RN-02 a RN-04)
class ItemPayload(CamelModel):
    # Enum estrito: "produto" (minusculas) ou um tipo desconhecido dao 400, nunca null.
    tipo: TipoItem
    codigo: Annotated[str, StringConstraints(strip_whitespace=True, max_length=40)] | None = Field(
        default=None, examples=["MSE-01"], description="Único na empresa, se informado."
    )
    nome: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=150)]
    descricao: Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)] | None = (
        None
    )
    unidade: str | None = Field(
        default=None,
        examples=["UN"],
        description="1 a 6 letras/dígitos (ex.: UN, KG, PÇ, M²), em maiúsculas. Padrão: UN/H.",
    )
    preco: Annotated[
        Decimal,
        Field(ge=0, le=PRECO_MAXIMO, max_digits=12, decimal_places=2),
        # O esquema publicado diz so "string" (numero JSON e recusado, D-136).
        WithJsonSchema(
            {
                "type": "string",
                "pattern": r"^-?[0-9]+(\.[0-9]+)?$",
                "examples": ["89.90"],
                "description": 'Decimal em texto, com ponto e até 2 casas (ex.: "89.90"). '
                'Mínimo "0", máximo "9999999999.99".',
            }
        ),
    ]
    categoria_id: UUID | None = None

    @field_validator("codigo", "descricao")
    @classmethod
    def _opcional_em_branco_vira_none(cls, valor: str | None) -> str | None:
        return _vazio_para_none(valor)

    @field_validator("unidade", mode="before")
    @classmethod
    def _unidade(cls, valor: Any) -> Any:
        """Decisao do autor: aceita minusculas e grava em maiusculas ("kg" -> "KG")."""
        if not isinstance(valor, str):
            return valor
        texto = valor.strip().upper()
        if not texto:
            return None
        # Letras e digitos, inclusive com acento e expoente: UN, KG, PÇ, M², M³ (D-137).
        if len(texto) > 6 or not texto.isalnum():
            raise ValueError("deve ter de 1 a 6 letras ou dígitos, sem espaços nem pontuação")
        return texto

    @field_validator("preco", mode="before")
    @classmethod
    def _preco_em_texto(cls, valor: Any) -> Any:
        """RNF-033 e decisao do autor: so texto decimal com ponto; numero JSON (float) da 400."""
        if not isinstance(valor, str):
            raise ValueError('informe o preço como texto decimal, ex.: "89.90"')
        texto = valor.strip()
        if not _DECIMAL_EM_TEXTO.fullmatch(texto):
            raise ValueError('deve ser um decimal com ponto, ex.: "89.90"')
        return texto

    @field_validator("preco")
    @classmethod
    def _sem_zero_negativo(cls, valor: Decimal) -> Decimal:
        """ "-0.00" e aceito como zero, mas nunca devolvido com sinal."""
        return valor.copy_abs() if valor == 0 else valor

    def para_dominio(self) -> DadosItem:
        return DadosItem(
            tipo=self.tipo,
            codigo=self.codigo,
            nome=self.nome,
            descricao=self.descricao,
            unidade=self.unidade,
            preco=self.preco,
            categoria_id=self.categoria_id,
        )


class ItemAtualizacao(ItemPayload):
    versao: int = _VERSAO


class CategoriaResumoResponse(CamelModel):
    id: UUID
    nome: str

    @classmethod
    def de(cls, categoria: CategoriaResumo | None) -> "CategoriaResumoResponse | None":
        return cls(id=categoria.id, nome=categoria.nome) if categoria else None


class ItemResponse(CamelModel):
    # Sem o estoque minimo (RN-07): comentario, e nao docstring, para nao ir ao OpenAPI.
    id: UUID
    tipo: TipoItem
    codigo: str | None
    nome: str
    descricao: str | None
    unidade: str
    preco: str = Field(examples=["3499.90"], description="Decimal em texto, 2 casas (RNF-033).")
    categoria: CategoriaResumoResponse | None
    ativo: bool
    criado_em: datetime
    atualizado_em: datetime
    versao: int

    @classmethod
    def de(cls, item: ItemCatalogo) -> "ItemResponse":
        return cls(
            id=item.id,
            tipo=item.tipo,
            codigo=item.codigo,
            nome=item.nome,
            descricao=item.descricao,
            unidade=item.unidade,
            preco=_preco_texto(item.preco),
            categoria=CategoriaResumoResponse.de(item.categoria),
            ativo=item.ativo,
            criado_em=item.criado_em.astimezone(UTC),  # sempre UTC (RNF-033)
            atualizado_em=item.atualizado_em.astimezone(UTC),
            versao=item.versao,
        )

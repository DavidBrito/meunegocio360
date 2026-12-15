"""DTOs da API de vendas (camelCase, RNF-BE-11). Valores decimais como *string* (RNF-033)."""

import re
from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Annotated, Any
from uuid import UUID

from pydantic import Field, StringConstraints, WithJsonSchema, field_validator

from meunegocio360_core.shared.schemas import CamelModel
from meunegocio360_core.venda.application.casos_de_uso import ItemEntrada
from meunegocio360_core.venda.application.dto import UsuarioRef, VendaDetalhe, VendaResumo
from meunegocio360_core.venda.domain.models import ContaReceberResumo, ItemVenda
from meunegocio360_core.venda.domain.ports import ClienteDaVenda

_DECIMAL_EM_TEXTO = re.compile(r"-?[0-9]+(\.[0-9]+)?")  # so digitos ASCII


def _utc(valor: datetime) -> datetime:
    return valor.astimezone(UTC)  # sempre UTC (RNF-033)


def _utc_opcional(valor: datetime | None) -> datetime | None:
    return _utc(valor) if valor is not None else None


def _dinheiro(valor: Decimal) -> str:
    return f"{valor:.2f}"


def _quantidade(valor: Decimal) -> str:
    return f"{valor:.3f}"


# ---------------------------------------------------------------------------------- entrada


class ItemPayload(CamelModel):
    item_catalogo_id: UUID
    # RN-03: > 0, ate 3 casas, no maximo 999999.999. So texto decimal (RNF-033, como no catalogo).
    quantidade: Annotated[
        Decimal,
        Field(gt=0, le=Decimal("999999.999"), max_digits=9, decimal_places=3),
        WithJsonSchema(
            {
                "type": "string",
                "pattern": r"^-?[0-9]+(\.[0-9]+)?$",
                "examples": ["2.500"],
                "description": 'Decimal em texto, até 3 casas. Maior que "0", máximo "999999.999".',
            }
        ),
    ]
    # RN-03: opcional (padrao: preco do catalogo), >= 0, ate 2 casas, no maximo 9999999999.99.
    preco_unitario: (
        Annotated[
            Decimal,
            Field(ge=0, le=Decimal("9999999999.99"), max_digits=12, decimal_places=2),
            WithJsonSchema(
                {
                    "type": "string",
                    "pattern": r"^-?[0-9]+(\.[0-9]+)?$",
                    "examples": ["89.90"],
                    "description": (
                        "Opcional: sem ele vale o preço atual do catálogo. Decimal em texto, "
                        'até 2 casas, de "0" a "9999999999.99".'
                    ),
                }
            ),
        ]
        | None
    ) = None

    @field_validator("quantidade", "preco_unitario", mode="before")
    @classmethod
    def _decimal_em_texto(cls, valor: Any) -> Any:
        """RNF-033: so texto decimal com ponto; numero JSON (float) da 400."""
        if valor is None:
            return valor
        if not isinstance(valor, str):
            raise ValueError('informe o valor como texto decimal, ex.: "89.90"')
        texto = valor.strip()
        if not _DECIMAL_EM_TEXTO.fullmatch(texto):
            raise ValueError('deve ser um decimal com ponto, ex.: "89.90"')
        return texto

    @field_validator("preco_unitario")
    @classmethod
    def _sem_zero_negativo(cls, valor: Decimal | None) -> Decimal | None:
        """ "-0.00" e aceito como zero, mas nunca guardado com sinal."""
        return valor.copy_abs() if valor is not None and valor == 0 else valor

    def para_entrada(self) -> ItemEntrada:
        return ItemEntrada(self.item_catalogo_id, self.quantidade, self.preco_unitario)


# Datas de negocio plausiveis: evita estourar o calendario (ano 10000) ao somar meses (RNF-BE-15).
DATA_MINIMA = date(2000, 1, 1)
DATA_MAXIMA = date(2100, 12, 31)


class VendaPayload(CamelModel):
    cliente_id: UUID
    data_venda: date | None = Field(
        default=None,
        ge=DATA_MINIMA,
        le=DATA_MAXIMA,
        description="AAAA-MM-DD, de 2000-01-01 a 2100-12-31; padrão: hoje no fuso da empresa.",
    )
    observacao: Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)] | None = (
        None
    )
    itens: list[ItemPayload] = Field(default_factory=list, max_length=100)

    @field_validator("observacao")
    @classmethod
    def _em_branco_vira_none(cls, valor: str | None) -> str | None:
        return valor or None

    def para_entrada(self) -> list[ItemEntrada]:
        return [i.para_entrada() for i in self.itens]


class VendaAtualizacao(VendaPayload):
    versao: int = Field(ge=0, description="Versão lida (controle otimista, RNF-BE-28).")


class ConfirmacaoPayload(CamelModel):
    versao: int = Field(ge=0, description="Versão lida (controle otimista, RNF-BE-28).")
    parcelas: int = Field(default=1, ge=1, le=12, description="De 1 a 12 (padrão 1).")
    primeiro_vencimento: date | None = Field(
        default=None,
        ge=DATA_MINIMA,
        le=DATA_MAXIMA,
        description=(
            "AAAA-MM-DD, até 2100-12-31; padrão: a data da venda; não pode ser anterior a ela."
        ),
    )


class CancelamentoPayload(CamelModel):
    versao: int = Field(ge=0, description="Versão lida (controle otimista, RNF-BE-28).")
    motivo: Annotated[str, StringConstraints(strip_whitespace=True, min_length=5, max_length=300)]


# ----------------------------------------------------------------------------------- saida


class ClienteResponse(CamelModel):
    id: UUID
    nome: str
    documento: str

    @classmethod
    def de(cls, cliente: ClienteDaVenda) -> "ClienteResponse":
        return cls(id=cliente.id, nome=cliente.nome, documento=cliente.documento)


class ClienteResumoResponse(CamelModel):
    id: UUID
    nome: str


class UsuarioResponse(CamelModel):
    id: UUID
    nome: str

    @classmethod
    def de(cls, usuario: UsuarioRef | None) -> "UsuarioResponse | None":
        return cls(id=usuario.id, nome=usuario.nome) if usuario else None


class ItemVendaResponse(CamelModel):
    id: UUID
    item_catalogo_id: UUID
    codigo: str | None
    nome: str
    tipo: str
    unidade: str
    quantidade: str
    preco_unitario: str
    total: str

    @classmethod
    def de(cls, item: ItemVenda) -> "ItemVendaResponse":
        return cls(
            id=item.id,
            item_catalogo_id=item.item_catalogo_id,
            codigo=item.codigo,
            nome=item.nome,
            tipo=item.tipo,
            unidade=item.unidade,
            quantidade=_quantidade(item.quantidade),
            preco_unitario=_dinheiro(item.preco_unitario),
            total=_dinheiro(item.total),
        )


class ContaReceberResumoResponse(CamelModel):
    id: UUID
    parcela: int
    total_parcelas: int
    valor: str
    vencimento: date

    @classmethod
    def de(cls, conta: ContaReceberResumo) -> "ContaReceberResumoResponse":
        return cls(
            id=conta.id,
            parcela=conta.parcela,
            total_parcelas=conta.total_parcelas,
            valor=_dinheiro(conta.valor),
            vencimento=conta.vencimento,
        )


class HistoricoResponse(CamelModel):
    acao: str
    usuario: str | None
    ocorrido_em: datetime
    detalhe: str | None


class VendaResponse(CamelModel):
    id: UUID
    numero: int | None
    status: str
    cliente: ClienteResponse | None
    data_venda: date
    observacao: str | None
    itens: list[ItemVendaResponse]
    total: str
    confirmada_em: datetime | None
    confirmada_por: UsuarioResponse | None
    cancelada_em: datetime | None
    cancelada_por: UsuarioResponse | None
    motivo_cancelamento: str | None
    contas_receber: list[ContaReceberResumoResponse]
    historico: list[HistoricoResponse]
    criado_em: datetime
    atualizado_em: datetime
    versao: int

    @classmethod
    def de(cls, detalhe: VendaDetalhe) -> "VendaResponse":
        venda = detalhe.venda
        return cls(
            id=venda.id,
            numero=venda.numero,
            status=venda.status.value,
            cliente=ClienteResponse.de(detalhe.cliente) if detalhe.cliente else None,
            data_venda=venda.data_venda,
            observacao=venda.observacao,
            itens=[ItemVendaResponse.de(i) for i in venda.itens],
            total=_dinheiro(venda.total),
            confirmada_em=_utc_opcional(venda.confirmada_em),
            confirmada_por=UsuarioResponse.de(detalhe.confirmada_por),
            cancelada_em=_utc_opcional(venda.cancelada_em),
            cancelada_por=UsuarioResponse.de(detalhe.cancelada_por),
            motivo_cancelamento=venda.motivo_cancelamento,
            contas_receber=[ContaReceberResumoResponse.de(c) for c in detalhe.contas_receber],
            historico=[
                HistoricoResponse(
                    acao=h.acao,
                    usuario=h.usuario,
                    ocorrido_em=_utc(h.ocorrido_em),
                    detalhe=h.detalhe,
                )
                for h in detalhe.historico
            ],
            criado_em=_utc(venda.criado_em),
            atualizado_em=_utc(venda.atualizado_em),
            versao=venda.versao,
        )


class VendaResumoResponse(CamelModel):
    """Linha da listagem: sem itens, histórico nem contas."""

    id: UUID
    numero: int | None
    status: str
    cliente: ClienteResumoResponse | None
    data_venda: date
    total: str
    confirmada_em: datetime | None
    cancelada_em: datetime | None
    criado_em: datetime
    atualizado_em: datetime
    versao: int

    @classmethod
    def de(cls, resumo: VendaResumo) -> "VendaResumoResponse":
        venda = resumo.venda
        cliente = resumo.cliente
        return cls(
            id=venda.id,
            numero=venda.numero,
            status=venda.status.value,
            cliente=ClienteResumoResponse(id=cliente.id, nome=cliente.nome) if cliente else None,
            data_venda=venda.data_venda,
            total=_dinheiro(venda.total),
            confirmada_em=_utc_opcional(venda.confirmada_em),
            cancelada_em=_utc_opcional(venda.cancelada_em),
            criado_em=_utc(venda.criado_em),
            atualizado_em=_utc(venda.atualizado_em),
            versao=venda.versao,
        )

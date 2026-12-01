"""DTOs da API de clientes (camelCase, RNF-BE-11). A entidade nunca e exposta (RNF-BE-02)."""

from datetime import UTC, datetime
from uuid import UUID

from pydantic import Field

from meunegocio360_core.cliente.domain.models import Cliente, DadosCliente
from meunegocio360_core.shared.pessoa import TipoPessoa
from meunegocio360_core.shared.schemas import CamelModel, PessoaPayload


class ClientePayload(PessoaPayload):
    def para_dominio(self) -> DadosCliente:
        return DadosCliente(
            tipo_pessoa=self.tipo_pessoa,
            nome=self.nome,
            documento=self.documento,
            email=self.email,
            telefone=self.telefone,
        )


class ClienteAtualizacao(ClientePayload):
    versao: int = Field(ge=0, description="Versão lida (controle otimista, RNF-BE-28).")


class ClienteResponse(CamelModel):
    id: UUID
    tipo_pessoa: TipoPessoa
    nome: str
    documento: str
    email: str | None
    telefone: str | None
    ativo: bool
    criado_em: datetime
    atualizado_em: datetime
    versao: int

    @classmethod
    def de(cls, cliente: Cliente) -> "ClienteResponse":
        return cls(
            id=cliente.id,
            tipo_pessoa=cliente.tipo_pessoa,
            nome=cliente.nome,
            documento=cliente.documento,
            email=cliente.email,
            telefone=cliente.telefone,
            ativo=cliente.ativo,
            criado_em=cliente.criado_em.astimezone(UTC),  # sempre UTC (RNF-033)
            atualizado_em=cliente.atualizado_em.astimezone(UTC),
            versao=cliente.versao,
        )

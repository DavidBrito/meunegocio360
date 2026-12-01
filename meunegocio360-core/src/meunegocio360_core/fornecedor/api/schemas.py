"""DTOs da API de fornecedores (camelCase, RNF-BE-11). A entidade nunca e exposta (RNF-BE-02)."""

from datetime import UTC, datetime
from uuid import UUID

from pydantic import Field

from meunegocio360_core.fornecedor.domain.models import DadosFornecedor, Fornecedor
from meunegocio360_core.shared.pessoa import TipoPessoa
from meunegocio360_core.shared.schemas import CamelModel, PessoaPayload


class FornecedorPayload(PessoaPayload):
    def para_dominio(self) -> DadosFornecedor:
        return DadosFornecedor(
            tipo_pessoa=self.tipo_pessoa,
            nome=self.nome,
            documento=self.documento,
            email=self.email,
            telefone=self.telefone,
        )


class FornecedorAtualizacao(FornecedorPayload):
    versao: int = Field(ge=0, description="Versão lida (controle otimista, RNF-BE-28).")


class FornecedorResponse(CamelModel):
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
    def de(cls, fornecedor: Fornecedor) -> "FornecedorResponse":
        return cls(
            id=fornecedor.id,
            tipo_pessoa=fornecedor.tipo_pessoa,
            nome=fornecedor.nome,
            documento=fornecedor.documento,
            email=fornecedor.email,
            telefone=fornecedor.telefone,
            ativo=fornecedor.ativo,
            criado_em=fornecedor.criado_em.astimezone(UTC),  # sempre UTC (RNF-033)
            atualizado_em=fornecedor.atualizado_em.astimezone(UTC),
            versao=fornecedor.versao,
        )

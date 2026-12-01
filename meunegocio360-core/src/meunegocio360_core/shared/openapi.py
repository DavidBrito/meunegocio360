"""Exemplos de erro ``problem+json`` para a documentacao OpenAPI (RNF-030)."""

from typing import Any

from fastapi.security import HTTPBearer
from pydantic import BaseModel

# Documenta o esquema Bearer no OpenAPI (botao "Authorize" da Swagger UI). A validacao real
# do token e do AuthGateMiddleware.
bearer_scheme = HTTPBearer(auto_error=False, description="Token de acesso (JWT) do login.")


class FieldError(BaseModel):
    field: str
    message: str


class ProblemDetail(BaseModel):
    type: str
    title: str
    status: int
    detail: str
    instance: str
    code: str
    traceId: str | None = None  # noqa: N815 - nome fixado pelo contrato (RNF-BE-14)
    errors: list[FieldError] | None = None


Respostas = dict[int | str, dict[str, Any]]


def _exemplos(resposta: dict[str, Any]) -> dict[str, dict[str, Any]]:
    """Exemplos nomeados (`code` -> exemplo) de uma resposta, com um ou varios exemplos."""
    conteudo = resposta["content"]["application/problem+json"]
    if "examples" in conteudo:
        return dict(conteudo["examples"])
    exemplo = conteudo["example"]
    return {exemplo["code"]: {"summary": exemplo["code"], "value": exemplo}}


def mesclar_respostas(*grupos: Respostas) -> Respostas:
    """Junta grupos de ``responses=`` sem que um status repetido apague o outro.

    Ex.: o ``422`` de regra de negocio de uma rota e o ``422 COMPANY_NOT_ACTIVE`` da empresa
    ativa viram um so ``422`` com os dois exemplos (``examples``) na Swagger UI.
    """
    resultado: Respostas = {}
    for grupo in grupos:
        for status, resposta in grupo.items():
            if status not in resultado:
                resultado[status] = resposta
                continue
            exemplos = {**_exemplos(resultado[status]), **_exemplos(resposta)}
            resultado[status] = {
                "model": ProblemDetail,
                "description": " ou ".join(exemplos),
                "content": {"application/problem+json": {"examples": exemplos}},
            }
    return resultado


def problem_responses(*examples: tuple[int, str, str]) -> Respostas:
    """Monta ``responses=`` a partir de tuplas ``(status, code, detail)``.

    Varias tuplas com o mesmo status viram um so status com varios exemplos.
    """
    grupos: list[Respostas] = []
    for status, code, detail in examples:
        slug = code.lower().replace("_", "-")
        grupos.append(
            {
                status: {
                    "model": ProblemDetail,
                    "description": code,
                    "content": {
                        "application/problem+json": {
                            "example": {
                                "type": f"https://meunegocio360.com.br/problemas/{slug}",
                                "title": code,
                                "status": status,
                                "detail": detail,
                                "instance": "/api/v1/auth/...",
                                "code": code,
                                "traceId": "9f1c2e7a-0000-0000-0000-000000000000",
                            }
                        }
                    },
                }
            }
        )
    return mesclar_respostas(*grupos)

"""Endpoints de vendas (RF-BE-007). Controllers finos (RNF-BE-01)."""

from collections.abc import Iterator
from contextlib import contextmanager
from datetime import date
from enum import StrEnum
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, Security

from meunegocio360_core.empresa import EMPRESA_ATIVA_RESPONSES, empresa_ativa_id
from meunegocio360_core.shared.errors import AppError, traduzir_erros
from meunegocio360_core.shared.openapi import (
    bearer_scheme,
    mesclar_respostas,
    problem_responses,
)
from meunegocio360_core.shared.pagination import Page, PageParams, page_params
from meunegocio360_core.shared.perfil import Perfil
from meunegocio360_core.shared.security import AccessClaims, require_perfis
from meunegocio360_core.venda.api.dependencies import (
    get_atualizar_venda,
    get_cancelar_venda,
    get_confirmar_venda,
    get_criar_venda,
    get_excluir_venda,
    get_listar_vendas,
    get_obter_venda,
)
from meunegocio360_core.venda.api.schemas import (
    CancelamentoPayload,
    ConfirmacaoPayload,
    VendaAtualizacao,
    VendaPayload,
    VendaResponse,
    VendaResumoResponse,
)
from meunegocio360_core.venda.application.casos_de_uso import (
    AtualizarVenda,
    CancelarVenda,
    ConfirmarVenda,
    CriarVenda,
    ExcluirVenda,
    ListarVendas,
    ObterVenda,
)
from meunegocio360_core.venda.domain.errors import (
    CampoInvalidoError,
    CustomerInvalidError,
    ItemInvalidError,
    SaleHasPaidReceivablesError,
    SaleInstallmentTooSmallError,
    SaleInvalidStatusError,
    SaleNotFoundError,
    SaleTotalLimitExceededError,
    SaleTotalZeroError,
    SaleWithoutItemsError,
    VersionConflictError,
)
from meunegocio360_core.venda.domain.models import StatusVenda

router = APIRouter(prefix="/api/v1/vendas", tags=["Vendas"])

# Matriz de autorizacao (RF-BE-007): ADMIN e OPERADOR_COMERCIAL; o financeiro recebe 403.
# O perfil e conferido ANTES da empresa ativa (dependencias do router rodam primeiro).
_exigir_perfil = require_perfis(Perfil.ADMIN, Perfil.OPERADOR_COMERCIAL)
acesso = [Security(bearer_scheme), Depends(_exigir_perfil)]


class StatusFiltro(StrEnum):
    RASCUNHO = "RASCUNHO"
    CONFIRMADA = "CONFIRMADA"
    CANCELADA = "CANCELADA"
    TODAS = "TODAS"


_PERMISSAO = (403, "ACCESS_DENIED", "Seu perfil não tem permissão para esta operação.")
_NAO_ENCONTRADA = (404, "SALE_NOT_FOUND", "Venda não encontrada na empresa ativa.")
_VALIDACAO = (400, "VALIDATION_ERROR", "Um ou mais campos são inválidos.")
_CONFLITO = (409, "VERSION_CONFLICT", "O registro foi alterado por outra pessoa.")
_STATUS = (422, "SALE_INVALID_STATUS", "A operação não é permitida no status atual da venda.")
_NEGOCIO = {
    SaleNotFoundError: (
        404,
        "SALE_NOT_FOUND",
        "Venda não encontrada",
        "Nenhuma venda da empresa ativa corresponde ao identificador informado.",
    ),
    CustomerInvalidError: (
        422,
        "CUSTOMER_INVALID",
        "Cliente inválido",
        "O cliente informado não existe ou está inativo.",
    ),
    SaleTotalLimitExceededError: (
        422,
        "SALE_TOTAL_LIMIT_EXCEEDED",
        "Total acima do limite",
        "O total de um item ou da venda excede 9999999999.99.",
    ),
    SaleWithoutItemsError: (
        422,
        "SALE_WITHOUT_ITEMS",
        "Venda sem itens",
        "Inclua ao menos um item para confirmar a venda.",
    ),
    SaleTotalZeroError: (
        422,
        "SALE_TOTAL_ZERO",
        "Total igual a zero",
        "O total da venda deve ser maior que zero para confirmá-la.",
    ),
    SaleInstallmentTooSmallError: (
        422,
        "SALE_INSTALLMENT_TOO_SMALL",
        "Parcelas pequenas demais",
        "O total da venda não comporta esse número de parcelas: cada parcela deve ser de, "
        "no mínimo, 0.01. Reduza as parcelas.",
    ),
    SaleInvalidStatusError: (
        422,
        "SALE_INVALID_STATUS",
        "Status inválido para a operação",
        "A operação não é permitida no status atual da venda.",
    ),
    SaleHasPaidReceivablesError: (
        422,
        "SALE_HAS_PAID_RECEIVABLES",
        "Venda com conta paga",
        "A venda possui conta a receber paga. O financeiro deve estornar a baixa antes.",
    ),
    VersionConflictError: (
        409,
        "VERSION_CONFLICT",
        "Versão desatualizada",
        "O registro foi alterado por outra pessoa. Recarregue e tente novamente.",
    ),
}


@contextmanager
def _traduzir() -> Iterator[None]:
    """Erros de dominio -> problem+json; os que levam `errors[]` (campo/linha) ficam aqui."""
    try:
        with traduzir_erros(_NEGOCIO):
            yield
    except ItemInvalidError as exc:
        raise AppError(
            422,
            "ITEM_INVALID",
            "Item inválido",
            "Um ou mais itens não existem ou estão inativos.",
            errors=[
                {
                    "field": f"itens.{indice}.itemCatalogoId",
                    "message": "item inexistente ou inativo",
                }
                for indice in exc.indices
            ],
        ) from None
    except CampoInvalidoError as exc:
        raise AppError(
            400,
            "VALIDATION_ERROR",
            "Dados inválidos",
            "Um ou mais campos são inválidos.",
            type_slug="validacao",
            errors=[{"field": exc.campo, "message": exc.mensagem}],
        ) from None


# Ordenacao permitida da listagem (RNF-BE-16): so estes campos.
_paginacao = page_params(
    allowed_sort={"dataVenda", "numero", "total", "criadoEm"}, default_sort="dataVenda,desc"
)

_ITEM_INVALIDO = (422, "ITEM_INVALID", "Item inexistente ou inativo (índice da linha em errors[]).")
_CLIENTE_INVALIDO = (422, "CUSTOMER_INVALID", "Cliente inexistente ou inativo.")
_LIMITE = (422, "SALE_TOTAL_LIMIT_EXCEEDED", "Total de item ou da venda acima do limite.")


@router.get(
    "",
    response_model=Page[VendaResumoResponse],
    summary="Lista e busca vendas",
    description=(
        "Paginada. `q` procura pelo **número** (igual) ou pelo **nome do cliente** (contém, sem "
        "distinguir maiúsculas e acentos). `status`: `RASCUNHO`, `CONFIRMADA`, `CANCELADA` ou "
        "`TODAS` (padrão). `de` e `ate` formam um intervalo **inclusivo** de `dataVenda`. Os "
        "filtros combinam entre si (E). `sort`: `dataVenda` (padrão, decrescente), `numero`, "
        "`total` ou `criadoEm`."
    ),
    dependencies=acesso,
    responses={
        **problem_responses(_VALIDACAO, _PERMISSAO),
        **EMPRESA_ATIVA_RESPONSES,
    },
)
def listar(
    q: str | None = Query(None, max_length=160, description="Número ou nome do cliente."),
    status: StatusFiltro = Query(StatusFiltro.TODAS),
    cliente_id: UUID | None = Query(None, alias="clienteId"),
    de: date | None = Query(None, description="Data de venda inicial (inclusiva), AAAA-MM-DD."),
    ate: date | None = Query(None, description="Data de venda final (inclusiva), AAAA-MM-DD."),
    params: PageParams = Depends(_paginacao),
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: ListarVendas = Depends(get_listar_vendas),
) -> Page[VendaResumoResponse]:
    if de is not None and ate is not None and de > ate:
        raise AppError(
            400,
            "VALIDATION_ERROR",
            "Dados inválidos",
            "Um ou mais parâmetros são inválidos.",
            type_slug="validacao",
            errors=[{"field": "de", "message": "não pode ser maior que 'ate'"}],
        )
    itens, total = use_case.execute(
        empresa_id,
        status=None if status == StatusFiltro.TODAS else StatusVenda(status.value),
        cliente_id=cliente_id,
        de=de,
        ate=ate,
        q=q,
        offset=params.offset,
        limit=params.size,
        sort_field=params.sort_field,
        descending=params.descending,
    )
    return Page.of([VendaResumoResponse.de(item) for item in itens], params, total)


@router.post(
    "",
    status_code=201,
    response_model=VendaResponse,
    summary="Cria um rascunho de venda",
    description=(
        "O rascunho pode ficar sem itens e não tem número. O total é **sempre calculado no "
        "servidor** (`quantidade × precoUnitario` por item, arredondado a 2 casas com *half-up*, "
        "e a soma). Sem `precoUnitario`, vale o preço atual do catálogo, gravado na venda "
        "(*snapshot*). A empresa nunca é informada: é a empresa ativa."
    ),
    dependencies=acesso,
    responses={
        **problem_responses(_VALIDACAO, _PERMISSAO, _CLIENTE_INVALIDO, _ITEM_INVALIDO, _LIMITE),
        **EMPRESA_ATIVA_RESPONSES,
    },
)
def criar(
    body: VendaPayload,
    response: Response,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: CriarVenda = Depends(get_criar_venda),
) -> VendaResponse:
    with _traduzir():
        detalhe = use_case.execute(
            empresa_id,
            cliente_id=body.cliente_id,
            data_venda=body.data_venda,
            observacao=body.observacao,
            itens=body.para_entrada(),
        )
    response.headers["Location"] = f"/api/v1/vendas/{detalhe.venda.id}"
    return VendaResponse.de(detalhe)


@router.get(
    "/{venda_id}",
    response_model=VendaResponse,
    summary="Consulta uma venda",
    description="Devolve a venda com itens, resumo das contas a receber e histórico de auditoria.",
    dependencies=acesso,
    responses={**problem_responses(_PERMISSAO, _NAO_ENCONTRADA), **EMPRESA_ATIVA_RESPONSES},
)
def consultar(
    venda_id: UUID,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: ObterVenda = Depends(get_obter_venda),
) -> VendaResponse:
    with _traduzir():
        return VendaResponse.de(use_case.execute(empresa_id, venda_id))


@router.put(
    "/{venda_id}",
    response_model=VendaResponse,
    summary="Edita um rascunho",
    description=(
        "Só rascunho. Leva todos os campos, a **substituição completa** dos itens e a `versao` "
        "lida. Venda confirmada ou cancelada responde `422 SALE_INVALID_STATUS`."
    ),
    dependencies=acesso,
    responses={
        **problem_responses(
            _VALIDACAO,
            _PERMISSAO,
            _NAO_ENCONTRADA,
            _CONFLITO,
            _STATUS,
            _CLIENTE_INVALIDO,
            _ITEM_INVALIDO,
            _LIMITE,
        ),
        **EMPRESA_ATIVA_RESPONSES,
    },
)
def atualizar(
    venda_id: UUID,
    body: VendaAtualizacao,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: AtualizarVenda = Depends(get_atualizar_venda),
) -> VendaResponse:
    with _traduzir():
        detalhe = use_case.execute(
            empresa_id,
            venda_id,
            cliente_id=body.cliente_id,
            data_venda=body.data_venda,
            observacao=body.observacao,
            itens=body.para_entrada(),
            versao=body.versao,
        )
    return VendaResponse.de(detalhe)


@router.delete(
    "/{venda_id}",
    status_code=204,
    summary="Exclui um rascunho",
    description=(
        "Somente rascunho (não gera histórico nem número). Venda confirmada ou cancelada "
        "responde `422 SALE_INVALID_STATUS`: use o cancelamento."
    ),
    dependencies=acesso,
    responses=mesclar_respostas(
        problem_responses(_PERMISSAO, _NAO_ENCONTRADA, _STATUS), EMPRESA_ATIVA_RESPONSES
    ),
)
def excluir(
    venda_id: UUID,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: ExcluirVenda = Depends(get_excluir_venda),
) -> Response:
    with _traduzir():
        use_case.execute(empresa_id, venda_id)
    return Response(status_code=204)


@router.post(
    "/{venda_id}/confirmacao",
    response_model=VendaResponse,
    summary="Confirma a venda",
    description=(
        "Exige ao menos um item e total maior que zero. Em **uma única transação** atribui o "
        "número sequencial da empresa, grava quem e quando confirmou, audita e gera as contas "
        "a receber (`parcelas` de 1 a 12, padrão 1; `primeiroVencimento` padrão = `dataVenda`, "
        "sem ser anterior a ela). Se qualquer etapa falhar, nada é gravado."
    ),
    dependencies=acesso,
    responses={
        **problem_responses(
            _VALIDACAO,
            _PERMISSAO,
            _NAO_ENCONTRADA,
            _CONFLITO,
            _STATUS,
            _CLIENTE_INVALIDO,
            _ITEM_INVALIDO,
            (422, "SALE_WITHOUT_ITEMS", "A venda não tem itens."),
            (422, "SALE_TOTAL_ZERO", "O total da venda é zero."),
            (
                422,
                "SALE_INSTALLMENT_TOO_SMALL",
                "O total não comporta o número de parcelas (parcela mínima de 0.01).",
            ),
        ),
        **EMPRESA_ATIVA_RESPONSES,
    },
)
def confirmar(
    venda_id: UUID,
    body: ConfirmacaoPayload,
    claims: AccessClaims = Depends(_exigir_perfil),
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: ConfirmarVenda = Depends(get_confirmar_venda),
) -> VendaResponse:
    with _traduzir():
        detalhe = use_case.execute(
            empresa_id,
            venda_id,
            claims.user_id,
            versao=body.versao,
            parcelas=body.parcelas,
            primeiro_vencimento=body.primeiro_vencimento,
        )
    return VendaResponse.de(detalhe)


@router.post(
    "/{venda_id}/cancelamento",
    response_model=VendaResponse,
    summary="Cancela a venda",
    description=(
        "Só venda confirmada, com `motivo` (5 a 300 caracteres). Não apaga a venda, os itens "
        "nem o histórico. Cancela também as contas a receber em aberto, na mesma transação; "
        "com conta paga, responde `422 SALE_HAS_PAID_RECEIVABLES`."
    ),
    dependencies=acesso,
    responses={
        **problem_responses(
            _VALIDACAO,
            _PERMISSAO,
            _NAO_ENCONTRADA,
            _CONFLITO,
            _STATUS,
            (422, "SALE_HAS_PAID_RECEIVABLES", "A venda tem conta a receber paga."),
        ),
        **EMPRESA_ATIVA_RESPONSES,
    },
)
def cancelar(
    venda_id: UUID,
    body: CancelamentoPayload,
    claims: AccessClaims = Depends(_exigir_perfil),
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: CancelarVenda = Depends(get_cancelar_venda),
) -> VendaResponse:
    with _traduzir():
        detalhe = use_case.execute(
            empresa_id, venda_id, claims.user_id, versao=body.versao, motivo=body.motivo
        )
    return VendaResponse.de(detalhe)

"""Itens comuns aos dois routers do catalogo: perfis, erros e respostas documentadas."""

from fastapi import Depends, Security

from meunegocio360_core.catalogo.domain.errors import (
    CategoryInUseError,
    CategoryInvalidError,
    CategoryNameDuplicateError,
    CategoryNotFoundError,
    ItemCodeDuplicateError,
    ItemHasHistoryError,
    ItemNotFoundError,
    ItemTypeImmutableError,
    VersionConflictError,
)
from meunegocio360_core.shared.errors import MapaDeErros
from meunegocio360_core.shared.openapi import bearer_scheme
from meunegocio360_core.shared.perfil import Perfil
from meunegocio360_core.shared.security import require_perfis

# Matriz de autorizacao (RF-BE-005): ADMIN e OPERADOR_COMERCIAL; o financeiro recebe 403.
# O perfil e conferido ANTES da empresa ativa (dependencias do router rodam primeiro).
ACESSO = [
    Security(bearer_scheme),
    Depends(require_perfis(Perfil.ADMIN, Perfil.OPERADOR_COMERCIAL)),
]

PERMISSAO = (403, "ACCESS_DENIED", "Seu perfil não tem permissão para esta operação.")
VALIDACAO = (400, "VALIDATION_ERROR", "Um ou mais campos são inválidos.")
VERSAO = (409, "VERSION_CONFLICT", "O registro foi alterado por outra pessoa.")

DETALHE_HISTORICO = (
    "O item possui vendas ou compras vinculadas e não pode ser excluído. Inative o item."
)
DETALHE_CATEGORIA_INVALIDA = (
    "A categoria informada não existe na empresa ativa ou está inativa. Escolha uma categoria "
    "ativa."
)


def _detalhe_em_uso(exc: Exception) -> str:
    quantidade = exc.quantidade if isinstance(exc, CategoryInUseError) else None
    if quantidade is None:
        return "A categoria possui itens vinculados e não pode ser excluída. Inative a categoria."
    itens = "1 item vinculado" if quantidade == 1 else f"{quantidade} itens vinculados"
    return f"A categoria possui {itens} e não pode ser excluída. Inative a categoria."


NEGOCIO: MapaDeErros = {
    ItemNotFoundError: (
        404,
        "ITEM_NOT_FOUND",
        "Item não encontrado",
        "Nenhum item da empresa ativa corresponde ao identificador informado.",
    ),
    ItemCodeDuplicateError: (
        409,
        "ITEM_CODE_DUPLICATE",
        "Código já cadastrado",
        "Já existe um item com este código nesta empresa (ele pode estar inativo).",
    ),
    ItemTypeImmutableError: (
        422,
        "ITEM_TYPE_IMMUTABLE",
        "Tipo não pode ser alterado",
        "O tipo do item (produto ou serviço) não pode ser alterado depois do cadastro.",
    ),
    ItemHasHistoryError: (422, "ITEM_HAS_HISTORY", "Item com histórico", DETALHE_HISTORICO),
    CategoryNotFoundError: (
        404,
        "CATEGORY_NOT_FOUND",
        "Categoria não encontrada",
        "Nenhuma categoria da empresa ativa corresponde ao identificador informado.",
    ),
    CategoryNameDuplicateError: (
        409,
        "CATEGORY_NAME_DUPLICATE",
        "Nome de categoria já cadastrado",
        "Já existe uma categoria com este nome nesta empresa (sem diferenciar maiúsculas e "
        "acentos; ela pode estar inativa).",
    ),
    CategoryInvalidError: (
        422,
        "CATEGORY_INVALID",
        "Categoria inválida",
        DETALHE_CATEGORIA_INVALIDA,
    ),
    CategoryInUseError: (422, "CATEGORY_IN_USE", "Categoria em uso", _detalhe_em_uso),
    VersionConflictError: (
        409,
        "VERSION_CONFLICT",
        "Versão desatualizada",
        "O registro foi alterado por outra pessoa. Recarregue e tente novamente.",
    ),
}

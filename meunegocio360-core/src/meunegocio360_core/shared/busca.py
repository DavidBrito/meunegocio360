"""Apoio a buscas por texto (RNF-BE-16, RNF-BE-26). Ver ADR 0006."""

import re

from sqlalchemy import ColumnElement, String, func, literal, or_

from meunegocio360_core.shared.pessoa import SituacaoFiltro

_SO_DIGITOS_E_MASCARA = re.compile(r"[\d.\-/\s]+")


def escape_like(texto: str) -> str:
    """Escapa os curingas do ``LIKE`` (``\\``, ``%`` e ``_``) para uma busca literal.

    Sem isso, um ``q`` com ``%`` ou ``_`` casaria quase tudo. Use com ``ESCAPE '\\'``.
    """
    return texto.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def contem_sem_acento(coluna: ColumnElement[str], texto: str) -> ColumnElement[bool]:
    """`coluna` contem `texto`, sem distinguir acentos e maiusculas (ADR 0006).

    O "contem" NAO pode usar a collation nao deterministica da coluna (o PostgreSQL nao
    suporta LIKE com ela): normaliza-se com `lower(f_unaccent(...))` e compara-se com
    `COLLATE "default"`. O texto vai como parametro vinculado, com curingas escapados.
    """
    termo = func.lower(func.f_unaccent(literal(escape_like(texto), String), type_=String))
    normalizada = func.lower(func.f_unaccent(coluna, type_=String)).collate("default")
    return normalizada.like(func.concat("%", termo, "%"), escape="\\")


def filtro_nome_ou_documento(
    coluna_nome: ColumnElement[str], coluna_documento: ColumnElement[str], q: str | None
) -> ColumnElement[bool] | None:
    """Nome: "contem", sem acento e sem caixa. Documento: prefixo dos digitos.

    A busca por documento so entra quando o termo tem apenas digitos e mascara.
    """
    texto = (q or "").strip()
    if not texto:
        return None
    condicoes = [contem_sem_acento(coluna_nome, texto)]
    if _SO_DIGITOS_E_MASCARA.fullmatch(texto):
        digitos = re.sub(r"\D", "", texto)
        if digitos:
            condicoes.append(coluna_documento.like(f"{digitos}%"))
    return or_(*condicoes)


def filtro_situacao(
    coluna_ativo: ColumnElement[bool], situacao: SituacaoFiltro
) -> ColumnElement[bool] | None:
    """`ATIVO` (padrao das selecoes), `INATIVO` ou `TODOS` (sem filtro)."""
    if situacao is SituacaoFiltro.ATIVO:
        return coluna_ativo.is_(True)
    if situacao is SituacaoFiltro.INATIVO:
        return coluna_ativo.is_(False)
    return None

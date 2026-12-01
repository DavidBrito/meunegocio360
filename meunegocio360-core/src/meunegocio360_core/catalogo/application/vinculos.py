"""Registro de verificadores de vinculo do item (RN-09): vendas e compras registram o seu."""

from meunegocio360_core.catalogo.domain.ports import VerificadorVinculoItem

_VERIFICADORES: list[VerificadorVinculoItem] = []


def registrar_verificador_vinculo(verificador: VerificadorVinculoItem) -> None:
    """Chamado na inicializacao pela feature que cria o vinculo (ex.: vendas).

    Compras ficam no servico Suprimentos: o verificador consulta a API dele (RNF-092).
    """
    _VERIFICADORES.append(verificador)


def verificadores_registrados() -> tuple[VerificadorVinculoItem, ...]:
    return tuple(_VERIFICADORES)

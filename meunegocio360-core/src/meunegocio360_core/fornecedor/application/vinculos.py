"""Registro de verificadores de vinculo (RN-04): compras e contas a pagar registram o seu."""

from meunegocio360_core.fornecedor.domain.ports import VerificadorVinculoFornecedor

_VERIFICADORES: list[VerificadorVinculoFornecedor] = []


def registrar_verificador_vinculo(verificador: VerificadorVinculoFornecedor) -> None:
    """Chamado na inicializacao pela feature que cria o vinculo (ex.: contas a pagar).

    Compras ficam no servico Suprimentos: o verificador consulta a API dele (RNF-092).
    """
    _VERIFICADORES.append(verificador)


def verificadores_registrados() -> tuple[VerificadorVinculoFornecedor, ...]:
    return tuple(_VERIFICADORES)

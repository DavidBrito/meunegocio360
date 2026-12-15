"""Calculos monetarios da venda (RN-04, RN-08). Somente `Decimal`, nunca `float` (RNF-033)."""

import calendar
from dataclasses import dataclass
from datetime import date
from decimal import ROUND_DOWN, ROUND_HALF_UP, Decimal

from meunegocio360_core.venda.domain.errors import (
    SaleInstallmentTooSmallError,
    SaleTotalLimitExceededError,
)

CENTAVO = Decimal("0.01")
MILESIMO = Decimal("0.001")
LIMITE_TOTAL = Decimal("9999999999.99")


@dataclass(frozen=True, slots=True)
class Parcela:
    numero: int
    valor: Decimal
    vencimento: date


def total_do_item(quantidade: Decimal, preco_unitario: Decimal) -> Decimal:
    """`quantidade x preco`, arredondado a 2 casas (HALF_UP) POR ITEM; confere o limite."""
    total = (quantidade * preco_unitario).quantize(CENTAVO, rounding=ROUND_HALF_UP)
    if total > LIMITE_TOTAL:
        raise SaleTotalLimitExceededError
    return total


def total_da_venda(totais_dos_itens: list[Decimal]) -> Decimal:
    total = sum(totais_dos_itens, Decimal("0.00"))
    if total > LIMITE_TOTAL:
        raise SaleTotalLimitExceededError
    return total


def somar_mes(base: date, meses: int = 1) -> date:
    """Mesmo dia do mes seguinte; se o dia nao existir, o ultimo dia do mes (RN-08)."""
    indice = base.year * 12 + (base.month - 1) + meses
    ano, mes = divmod(indice, 12)
    mes += 1
    return date(ano, mes, min(base.day, calendar.monthrange(ano, mes)[1]))


def dividir_em_parcelas(
    total: Decimal, quantidade: int, primeiro_vencimento: date
) -> list[Parcela]:
    """`total / quantidade` truncado em centavos; a ULTIMA parcela absorve a diferenca.

    Cada vencimento e o do primeiro somado de `n - 1` meses, mantendo o dia do primeiro (ou o
    ultimo dia do mes, quando nao existir): 31/01 -> 28/02 -> 31/03 (RN-08).
    """
    if total < CENTAVO * quantidade:  # alguma parcela sairia com 0.00 (conta exige valor > 0)
        raise SaleInstallmentTooSmallError
    base = (total / quantidade).quantize(CENTAVO, rounding=ROUND_DOWN)
    parcelas: list[Parcela] = []
    acumulado = Decimal("0.00")
    for numero in range(1, quantidade + 1):
        vencimento = (
            somar_mes(primeiro_vencimento, numero - 1) if numero > 1 else primeiro_vencimento
        )
        valor = base if numero < quantidade else total - acumulado
        acumulado += valor
        parcelas.append(Parcela(numero=numero, valor=valor, vencimento=vencimento))
    return parcelas

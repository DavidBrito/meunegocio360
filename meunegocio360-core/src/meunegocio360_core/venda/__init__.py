"""Feature `venda` (registro de vendas, RF-BE-007).

API publica para as demais features: quem implementar as contas a receber (RF-BE-008)
registra uma `ContasReceberDaVenda` com `registrar_contas_receber`, sem alterar esta feature.
A `Transacao` recebida pelas portas e opaca: a implementacao grava na mesma transacao da
venda. O restante (repositorio, modelos) e privado (RNF-BE-05).
"""

from meunegocio360_core.venda.application.contas import registrar_contas_receber
from meunegocio360_core.venda.domain.calculo import Parcela
from meunegocio360_core.venda.domain.errors import SaleHasPaidReceivablesError
from meunegocio360_core.venda.domain.models import ContaReceberResumo, Venda
from meunegocio360_core.venda.domain.ports import ContasReceberDaVenda, Transacao

__all__ = [
    "ContaReceberResumo",
    "ContasReceberDaVenda",
    "Parcela",
    "SaleHasPaidReceivablesError",
    "Transacao",
    "Venda",
    "registrar_contas_receber",
]

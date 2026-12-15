"""Registro das implementacoes de `ContasReceberDaVenda` (RN-08), como os verificadores.

O RF-BE-008 registra a sua com `registrar_contas_receber`, sem alterar a feature `venda`.
Sem nenhuma implementacao, a confirmacao nao gera contas e `contasReceber` volta vazio.
"""

from meunegocio360_core.venda.domain.ports import ContasReceberDaVenda

_IMPLEMENTACOES: list[ContasReceberDaVenda] = []


def registrar_contas_receber(implementacao: ContasReceberDaVenda) -> None:
    """Chamado na inicializacao por quem implementa as contas a receber (idempotente)."""
    if implementacao not in _IMPLEMENTACOES:
        _IMPLEMENTACOES.append(implementacao)


def contas_receber_registradas() -> tuple[ContasReceberDaVenda, ...]:
    return tuple(_IMPLEMENTACOES)

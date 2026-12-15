"""Erros de dominio da venda (traduzidos para codigos estaveis na camada api, RNF-BE-15)."""


class VendaError(Exception):
    """Base dos erros de negocio da venda."""


class SaleNotFoundError(VendaError):
    """Venda inexistente na empresa ativa (inclui vendas de outras empresas)."""


class CustomerInvalidError(VendaError):
    """Cliente inexistente, de outra empresa ou inativo (RN-02)."""


class ItemInvalidError(VendaError):
    """Item de catalogo inexistente, de outra empresa ou inativo (RN-02).

    `indices` sao as posicoes (a partir de 0) das linhas invalidas, devolvidas em `errors[]`.
    """

    def __init__(self, indices: list[int]) -> None:
        super().__init__(f"linhas invalidas: {indices}")
        self.indices = indices


class SaleTotalLimitExceededError(VendaError):
    """Total de item ou da venda acima de 9999999999.99 (RN-04)."""


class SaleWithoutItemsError(VendaError):
    """Confirmacao exige ao menos um item (RN-07)."""


class SaleTotalZeroError(VendaError):
    """Confirmacao exige total maior que zero (RN-07)."""


class SaleInstallmentTooSmallError(VendaError):
    """Total pequeno demais para o numero de parcelas: alguma sairia com valor zero (RN-07/08)."""


class SaleInvalidStatusError(VendaError):
    """Operacao incompativel com o status atual da venda (RN-06)."""


class SaleHasPaidReceivablesError(VendaError):
    """Cancelamento negado: ha conta a receber paga (RN-10). Lancado pela porta de contas."""


class VersionConflictError(VendaError):
    """A `versao` enviada esta desatualizada (RNF-BE-28)."""


class CampoInvalidoError(VendaError):
    """Campo invalido que so a regra de negocio detecta (ex.: vencimento anterior a venda)."""

    def __init__(self, campo: str, mensagem: str) -> None:
        super().__init__(mensagem)
        self.campo = campo
        self.mensagem = mensagem

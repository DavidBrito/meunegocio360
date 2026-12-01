"""Feature `fornecedor`.

API publica para as demais features: quem criar um vinculo com o fornecedor (compras,
contas a pagar) registra um `VerificadorVinculoFornecedor` com `registrar_verificador_vinculo`
(RN-04), sem alterar esta feature. O restante (repositorio, modelos) e privado (RNF-BE-05).
"""

from meunegocio360_core.fornecedor.application.vinculos import registrar_verificador_vinculo
from meunegocio360_core.fornecedor.domain.ports import VerificadorVinculoFornecedor

__all__ = ["VerificadorVinculoFornecedor", "registrar_verificador_vinculo"]

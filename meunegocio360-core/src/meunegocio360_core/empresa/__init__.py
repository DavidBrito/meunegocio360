"""Feature `empresa`.

API publica para as demais features (RNF-BE-05, RNF-096): elas NUNCA acessam o repositorio
nem os modelos da empresa; usam somente a dependencia `empresa_ativa_id`, que resolve o
`empresa_id` no servidor e responde `422 COMPANY_NOT_ACTIVE` quando nao ha empresa ativa.
`LeituraEmpresa` e a porta somente leitura (ex.: fuso horario da empresa).
"""

from meunegocio360_core.empresa.api.dependencies import (
    EMPRESA_ATIVA_RESPONSES,
    empresa_ativa_id,
    get_leitura_empresa,
)
from meunegocio360_core.empresa.application.leitura import LeituraEmpresa

__all__ = ["EMPRESA_ATIVA_RESPONSES", "LeituraEmpresa", "empresa_ativa_id", "get_leitura_empresa"]

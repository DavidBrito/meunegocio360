"""Feature `catalogo` (produtos, servicos e categorias).

API publica para as demais features: quem criar um vinculo com o item (vendas; compras, do
servico Suprimentos) registra um `VerificadorVinculoItem` com `registrar_verificador_vinculo`
(RN-09), sem alterar esta feature. `LeituraItens` (via `get_leitura_itens`) e a porta
somente leitura para validar o item e obter o *snapshot*. O restante (repositorios, modelos)
e privado (RNF-BE-05).
"""

from meunegocio360_core.catalogo.api.dependencies import get_leitura_itens
from meunegocio360_core.catalogo.application.leitura import LeituraItens, SnapshotItem
from meunegocio360_core.catalogo.application.vinculos import registrar_verificador_vinculo
from meunegocio360_core.catalogo.domain.ports import VerificadorVinculoItem

__all__ = [
    "LeituraItens",
    "SnapshotItem",
    "VerificadorVinculoItem",
    "get_leitura_itens",
    "registrar_verificador_vinculo",
]

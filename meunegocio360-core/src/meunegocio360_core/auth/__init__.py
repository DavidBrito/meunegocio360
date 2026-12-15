"""Feature `auth`.

API publica para as demais features: `LeituraUsuarios` (via `get_leitura_usuarios`) e a porta
somente leitura para exibir o nome de quem executou uma operacao (ex.: historico de vendas).
O restante (repositorios, modelos, hash de senha) e privado (RNF-BE-05).
"""

from meunegocio360_core.auth.api.dependencies import get_leitura_usuarios
from meunegocio360_core.auth.application.leitura import LeituraUsuarios

__all__ = ["LeituraUsuarios", "get_leitura_usuarios"]

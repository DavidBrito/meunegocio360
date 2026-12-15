"""Adaptadores das portas de leitura: usam so a interface publica das outras features."""

from collections.abc import Collection
from uuid import UUID

from meunegocio360_core.auth import LeituraUsuarios
from meunegocio360_core.catalogo import LeituraItens
from meunegocio360_core.cliente import LeituraClientes
from meunegocio360_core.empresa import LeituraEmpresa
from meunegocio360_core.venda.domain.ports import ClienteDaVenda, ItemParaVenda

FUSO_PADRAO = "America/Sao_Paulo"


class ClientesDaVendaAdapter:
    def __init__(self, leitura: LeituraClientes) -> None:
        self._leitura = leitura

    def obter_ativo(self, empresa_id: UUID, cliente_id: UUID) -> ClienteDaVenda | None:
        c = self._leitura.obter_ativo(empresa_id, cliente_id)
        return ClienteDaVenda(c.id, c.nome, c.documento, c.ativo) if c else None

    def obter_varios(
        self, empresa_id: UUID, cliente_ids: Collection[UUID]
    ) -> dict[UUID, ClienteDaVenda]:
        resumos = self._leitura.obter_resumos(empresa_id, cliente_ids)
        return {
            id_: ClienteDaVenda(c.id, c.nome, c.documento, c.ativo) for id_, c in resumos.items()
        }

    def ids_por_nome(self, empresa_id: UUID, texto: str) -> list[UUID]:
        return self._leitura.ids_por_nome(empresa_id, texto)


class ItensDaVendaAdapter:
    def __init__(self, leitura: LeituraItens) -> None:
        self._leitura = leitura

    def obter_ativo(self, empresa_id: UUID, item_id: UUID) -> ItemParaVenda | None:
        s = self._leitura.obter_item_ativo(empresa_id, item_id)
        return ItemParaVenda(s.id, s.codigo, s.nome, s.tipo, s.unidade, s.preco) if s else None


class UsuariosDaVendaAdapter:
    def __init__(self, leitura: LeituraUsuarios) -> None:
        self._leitura = leitura

    def nomes(self, usuario_ids: Collection[UUID]) -> dict[UUID, str]:
        return self._leitura.nomes_de_usuarios(usuario_ids)


class FusoDaEmpresaAdapter:
    def __init__(self, leitura: LeituraEmpresa) -> None:
        self._leitura = leitura

    def fuso_horario(self, empresa_id: UUID) -> str:
        return self._leitura.fuso_horario(empresa_id) or FUSO_PADRAO

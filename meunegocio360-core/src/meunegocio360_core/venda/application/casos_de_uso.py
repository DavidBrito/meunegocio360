"""Casos de uso da venda (RN-01 a RN-14). Transacoes na camada application (RNF-BE-04)."""

from collections.abc import Callable, Sequence
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo

from meunegocio360_core.shared.clock import Clock
from meunegocio360_core.venda.application.dto import (
    HistoricoDetalhe,
    UsuarioRef,
    VendaDetalhe,
    VendaResumo,
)
from meunegocio360_core.venda.domain.calculo import dividir_em_parcelas, total_da_venda
from meunegocio360_core.venda.domain.errors import (
    CampoInvalidoError,
    CustomerInvalidError,
    ItemInvalidError,
    SaleNotFoundError,
    VersionConflictError,
)
from meunegocio360_core.venda.domain.models import (
    DadosItemVenda,
    FiltroVendas,
    ItemVenda,
    StatusVenda,
    Venda,
    montar_item,
)
from meunegocio360_core.venda.domain.ports import (
    ClientesDaVenda,
    ContasReceberDaVenda,
    FusoDaEmpresa,
    ItensDaVenda,
    UsuariosDaVenda,
    VendaUnitOfWork,
)

UowFactory = Callable[[], VendaUnitOfWork]
ContasRegistradas = Callable[[], Sequence[ContasReceberDaVenda]]

ACAO_CONFIRMADA = "VENDA_CONFIRMADA"
ACAO_CANCELADA = "VENDA_CANCELADA"


@dataclass(frozen=True, slots=True)
class ItemEntrada:
    """Linha informada pelo cliente da API: item, quantidade e preco opcional (RN-03)."""

    item_catalogo_id: UUID
    quantidade: Decimal
    preco_unitario: Decimal | None


class MontadorDeDetalhe:
    """Enriquece a venda com cliente, nomes de usuarios, historico e resumo das contas."""

    def __init__(
        self,
        uow_factory: UowFactory,
        clientes: ClientesDaVenda,
        usuarios: UsuariosDaVenda,
        contas: ContasRegistradas,
    ) -> None:
        self._uow_factory = uow_factory
        self._clientes = clientes
        self._usuarios = usuarios
        self._contas = contas

    def montar(self, venda: Venda) -> VendaDetalhe:
        with self._uow_factory() as uow:
            historico = uow.auditoria.historico(venda.empresa_id, venda.id)
        ids = {h.usuario_id for h in historico}
        ids.update(i for i in (venda.confirmada_por, venda.cancelada_por) if i is not None)
        nomes = self._usuarios.nomes(ids)

        def ref(usuario_id: UUID | None) -> UsuarioRef | None:
            if usuario_id is None:
                return None
            return UsuarioRef(usuario_id, nomes.get(usuario_id, ""))

        contas = [
            conta for impl in self._contas() for conta in impl.resumir(venda.empresa_id, venda.id)
        ]
        cliente = self._clientes.obter_varios(venda.empresa_id, [venda.cliente_id]).get(
            venda.cliente_id
        )
        return VendaDetalhe(
            venda=venda,
            cliente=cliente,
            confirmada_por=ref(venda.confirmada_por),
            cancelada_por=ref(venda.cancelada_por),
            contas_receber=contas,
            historico=[
                HistoricoDetalhe(h.acao, nomes.get(h.usuario_id), h.ocorrido_em, h.detalhe)
                for h in historico
            ],
        )


def _montar_itens(
    empresa_id: UUID, entradas: Sequence[ItemEntrada], itens: ItensDaVenda
) -> list[ItemVenda]:
    """Valida cada linha (item ativo da empresa, RN-02) e guarda o *snapshot* (RN-05)."""
    montados: list[ItemVenda] = []
    invalidos: list[int] = []
    for indice, entrada in enumerate(entradas):
        item = itens.obter_ativo(empresa_id, entrada.item_catalogo_id)
        if item is None:
            invalidos.append(indice)
            continue
        preco = entrada.preco_unitario if entrada.preco_unitario is not None else item.preco
        dados = DadosItemVenda(
            item_catalogo_id=item.id,
            codigo=item.codigo,
            nome=item.nome,
            tipo=item.tipo,
            unidade=item.unidade,
            quantidade=entrada.quantidade,
            preco_unitario=preco,
        )
        montados.append(montar_item(uuid4(), indice, dados))
    if invalidos:
        raise ItemInvalidError(invalidos)
    return montados


class ListarVendas:
    def __init__(self, uow_factory: UowFactory, clientes: ClientesDaVenda) -> None:
        self._uow_factory = uow_factory
        self._clientes = clientes

    def execute(
        self,
        empresa_id: UUID,
        *,
        status: StatusVenda | None,
        cliente_id: UUID | None,
        de: date | None,
        ate: date | None,
        q: str | None,
        offset: int,
        limit: int,
        sort_field: str,
        descending: bool,
    ) -> tuple[list[VendaResumo], int]:
        texto = (q or "").strip()
        numero = int(texto) if texto.isascii() and texto.isdigit() and len(texto) <= 9 else None
        # RN-14: o nome do cliente vem da porta de `cliente` (RNF-BE-05), nao de um JOIN.
        ids = tuple(self._clientes.ids_por_nome(empresa_id, texto)) if texto else ()
        filtro = FiltroVendas(
            status=status,
            cliente_id=cliente_id,
            de=de,
            ate=ate,
            q_informado=bool(texto),
            q_numero=numero,
            q_cliente_ids=ids,
        )
        with self._uow_factory() as uow:
            vendas, total = uow.vendas.search(
                empresa_id,
                filtro,
                offset=offset,
                limit=limit,
                sort_field=sort_field,
                descending=descending,
            )
        clientes = self._clientes.obter_varios(empresa_id, {v.cliente_id for v in vendas})
        return [VendaResumo(v, clientes.get(v.cliente_id)) for v in vendas], total


class ObterVenda:
    def __init__(self, uow_factory: UowFactory, detalhe: MontadorDeDetalhe) -> None:
        self._uow_factory = uow_factory
        self._detalhe = detalhe

    def execute(self, empresa_id: UUID, venda_id: UUID) -> VendaDetalhe:
        with self._uow_factory() as uow:
            venda = uow.vendas.get(empresa_id, venda_id)
        if venda is None:
            raise SaleNotFoundError
        return self._detalhe.montar(venda)


class CriarVenda:
    def __init__(
        self,
        uow_factory: UowFactory,
        clock: Clock,
        clientes: ClientesDaVenda,
        itens: ItensDaVenda,
        fuso: FusoDaEmpresa,
        detalhe: MontadorDeDetalhe,
    ) -> None:
        self._uow_factory = uow_factory
        self._clock = clock
        self._clientes = clientes
        self._itens = itens
        self._fuso = fuso
        self._detalhe = detalhe

    def execute(
        self,
        empresa_id: UUID,
        *,
        cliente_id: UUID,
        data_venda: date | None,
        observacao: str | None,
        itens: Sequence[ItemEntrada],
    ) -> VendaDetalhe:
        agora = self._clock.now()
        if self._clientes.obter_ativo(empresa_id, cliente_id) is None:
            raise CustomerInvalidError
        linhas = _montar_itens(empresa_id, itens, self._itens)
        venda = Venda(
            id=uuid4(),
            empresa_id=empresa_id,
            cliente_id=cliente_id,
            numero=None,
            status=StatusVenda.RASCUNHO,
            # Padrao: "hoje" no fuso da empresa (RN-05 do RF-BE-002), nao no do servidor.
            data_venda=data_venda or _hoje(agora, self._fuso.fuso_horario(empresa_id)),
            observacao=observacao,
            itens=linhas,
            total=total_da_venda([i.total for i in linhas]),
            confirmada_em=None,
            confirmada_por=None,
            cancelada_em=None,
            cancelada_por=None,
            motivo_cancelamento=None,
            criado_em=agora,
            atualizado_em=agora,
            versao=0,
        )
        with self._uow_factory() as uow:
            uow.vendas.add(venda)
            uow.commit()
        return self._detalhe.montar(venda)


def _ler_venda(uow_factory: UowFactory, empresa_id: UUID, venda_id: UUID) -> Venda:
    """Leitura sem lock, em transacao curta (fechada antes de chamar outras features)."""
    with uow_factory() as uow:
        venda = uow.vendas.get(empresa_id, venda_id)
    if venda is None:
        raise SaleNotFoundError
    return venda


def _hoje(agora: datetime, fuso: str) -> date:
    return agora.astimezone(ZoneInfo(fuso)).date()


class AtualizarVenda:
    def __init__(
        self,
        uow_factory: UowFactory,
        clock: Clock,
        clientes: ClientesDaVenda,
        itens: ItensDaVenda,
        fuso: FusoDaEmpresa,
        detalhe: MontadorDeDetalhe,
    ) -> None:
        self._uow_factory = uow_factory
        self._clock = clock
        self._clientes = clientes
        self._itens = itens
        self._fuso = fuso
        self._detalhe = detalhe

    def execute(
        self,
        empresa_id: UUID,
        venda_id: UUID,
        *,
        cliente_id: UUID,
        data_venda: date | None,
        observacao: str | None,
        itens: Sequence[ItemEntrada],
        versao: int,
    ) -> VendaDetalhe:
        agora = self._clock.now()
        # As portas das outras features abrem a propria conexao: chamadas AQUI (sem transacao
        # nem lock da venda aberta) evitam segurar 2 conexoes por requisicao (esgota o pool).
        atual = _ler_venda(self._uow_factory, empresa_id, venda_id)
        atual.exigir_status(StatusVenda.RASCUNHO)  # RN-06, antes da versao
        if atual.versao != versao:
            raise VersionConflictError
        if self._clientes.obter_ativo(empresa_id, cliente_id) is None:
            raise CustomerInvalidError
        linhas = _montar_itens(empresa_id, itens, self._itens)
        data = data_venda or _hoje(agora, self._fuso.fuso_horario(empresa_id))
        with self._uow_factory() as uow:
            venda = uow.vendas.get(empresa_id, venda_id, for_update=True)
            if venda is None:
                raise SaleNotFoundError
            venda.exigir_status(StatusVenda.RASCUNHO)  # refeito sob o lock
            if venda.versao != versao:
                raise VersionConflictError
            venda.substituir(
                cliente_id=cliente_id,
                data_venda=data,
                observacao=observacao,
                itens=linhas,
                agora=agora,
            )
            uow.vendas.save(venda)
            uow.vendas.substituir_itens(venda)
            uow.commit()
        return self._detalhe.montar(venda)


class ExcluirVenda:
    def __init__(self, uow_factory: UowFactory) -> None:
        self._uow_factory = uow_factory

    def execute(self, empresa_id: UUID, venda_id: UUID) -> None:
        with self._uow_factory() as uow:
            venda = uow.vendas.get(empresa_id, venda_id, for_update=True)
            if venda is None:
                raise SaleNotFoundError
            venda.exigir_status(StatusVenda.RASCUNHO)
            uow.vendas.delete(venda)
            uow.commit()


class ConfirmarVenda:
    """RN-07: numero, auditoria e contas a receber em UMA transacao; falhou, nada e gravado."""

    def __init__(
        self,
        uow_factory: UowFactory,
        clock: Clock,
        clientes: ClientesDaVenda,
        itens: ItensDaVenda,
        contas: ContasRegistradas,
        detalhe: MontadorDeDetalhe,
    ) -> None:
        self._uow_factory = uow_factory
        self._clock = clock
        self._clientes = clientes
        self._itens = itens
        self._contas = contas
        self._detalhe = detalhe

    def execute(
        self,
        empresa_id: UUID,
        venda_id: UUID,
        usuario_id: UUID,
        *,
        versao: int,
        parcelas: int,
        primeiro_vencimento: date | None,
    ) -> VendaDetalhe:
        agora = self._clock.now()
        # Validacoes (inclusive as portas de outras features) ANTES do lock: cada porta abre
        # a propria conexao e segurar a da venda + o FOR UPDATE esgotaria o pool sob carga.
        atual = _ler_venda(self._uow_factory, empresa_id, venda_id)
        vencimento = primeiro_vencimento or atual.data_venda
        self._validar(empresa_id, atual, versao, vencimento)
        lista = dividir_em_parcelas(atual.total, parcelas, vencimento)
        with self._uow_factory() as uow:
            venda = uow.vendas.get(empresa_id, venda_id, for_update=True)
            if venda is None:
                raise SaleNotFoundError
            # Refeito sob o lock: a venda pode ter mudado desde a leitura acima.
            venda.exigir_status(StatusVenda.RASCUNHO)  # RN-06 (confirmacao repetida)
            if venda.versao != versao:
                raise VersionConflictError

            numero = uow.numeracao.proximo_numero(empresa_id)  # RN-09: atomico no banco
            venda.confirmar(numero, usuario_id, agora)
            uow.vendas.save(venda)
            uow.auditoria.registrar(empresa_id, venda.id, ACAO_CONFIRMADA, usuario_id, agora)
            for impl in self._contas():
                impl.gerar(uow.transacao, venda, lista, usuario_id, agora)
            uow.commit()
        return self._detalhe.montar(venda)

    def _validar(self, empresa_id: UUID, venda: Venda, versao: int, vencimento: date) -> None:
        venda.exigir_status(StatusVenda.RASCUNHO)
        if venda.versao != versao:
            raise VersionConflictError
        if vencimento < venda.data_venda:
            raise CampoInvalidoError("primeiroVencimento", "não pode ser anterior à data da venda")
        venda.validar_confirmacao()  # itens, total > 0
        # RN-02: cliente e itens ainda ativos na confirmacao.
        if self._clientes.obter_ativo(empresa_id, venda.cliente_id) is None:
            raise CustomerInvalidError
        invalidos = [
            i
            for i, item in enumerate(venda.itens)
            if self._itens.obter_ativo(empresa_id, item.item_catalogo_id) is None
        ]
        if invalidos:
            raise ItemInvalidError(invalidos)


class CancelarVenda:
    """RN-10: cancela a venda e as contas em aberto na mesma transacao."""

    def __init__(
        self,
        uow_factory: UowFactory,
        clock: Clock,
        contas: ContasRegistradas,
        detalhe: MontadorDeDetalhe,
    ) -> None:
        self._uow_factory = uow_factory
        self._clock = clock
        self._contas = contas
        self._detalhe = detalhe

    def execute(
        self, empresa_id: UUID, venda_id: UUID, usuario_id: UUID, *, versao: int, motivo: str
    ) -> VendaDetalhe:
        agora = self._clock.now()
        with self._uow_factory() as uow:
            venda = uow.vendas.get(empresa_id, venda_id, for_update=True)
            if venda is None:
                raise SaleNotFoundError
            venda.exigir_status(StatusVenda.CONFIRMADA)
            if venda.versao != versao:
                raise VersionConflictError
            venda.cancelar(motivo, usuario_id, agora)
            for impl in self._contas():
                impl.cancelar(uow.transacao, venda, usuario_id, agora)  # conta paga: recusa
            uow.vendas.save(venda)
            # O detalhe da auditoria guarda so o motivo, sem dado do cliente (RN-12, RNF-025).
            uow.auditoria.registrar(
                empresa_id, venda.id, ACAO_CANCELADA, usuario_id, agora, detalhe=motivo
            )
            uow.commit()
        return self._detalhe.montar(venda)

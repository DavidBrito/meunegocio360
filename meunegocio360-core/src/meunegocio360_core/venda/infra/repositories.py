"""Repositorio e Unit of Work da venda. Toda consulta filtra por `empresa_id` (RNF-096)."""

from datetime import datetime
from typing import Self
from uuid import UUID

from sqlalchemy import delete, false, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.orm.exc import StaleDataError

from meunegocio360_core.shared import auditoria, numeracao
from meunegocio360_core.venda.domain.errors import (
    CustomerInvalidError,
    ItemInvalidError,
    VersionConflictError,
)
from meunegocio360_core.venda.domain.models import (
    FiltroVendas,
    HistoricoVenda,
    ItemVenda,
    StatusVenda,
    Venda,
)
from meunegocio360_core.venda.infra.models import ItemVendaModel, VendaModel

ENTIDADE_AUDITORIA = "VENDA"
TIPO_NUMERACAO = "VENDA"

# Restricoes do banco -> erro de negocio (RNF-BE-15: nunca um 500 generico). So falham aqui se
# o cliente/item sumiu entre a validacao e a gravacao (corrida).
_CONSTRAINTS = {
    "fk_venda_cliente": lambda: CustomerInvalidError(),
    "fk_item_venda_item_catalogo": lambda: ItemInvalidError([]),
}

# Campos de ordenacao permitidos (nome do contrato -> coluna).
_ORDENACAO = {
    "dataVenda": VendaModel.data_venda,
    "numero": VendaModel.numero,
    "total": VendaModel.total,
    "criadoEm": VendaModel.criado_em,
}


def _traduzir(exc: IntegrityError) -> Exception:
    constraint = getattr(getattr(exc.orig, "diag", None), "constraint_name", None)
    fabrica = _CONSTRAINTS.get(constraint)
    return fabrica() if fabrica else exc


def _item_to_domain(model: ItemVendaModel) -> ItemVenda:
    return ItemVenda(
        id=model.id,
        item_catalogo_id=model.item_catalogo_id,
        ordem=model.ordem,
        codigo=model.codigo,
        nome=model.nome,
        tipo=model.tipo,
        unidade=model.unidade,
        quantidade=model.quantidade,
        preco_unitario=model.preco_unitario,
        total=model.total,
    )


def _to_domain(model: VendaModel, itens: list[ItemVenda]) -> Venda:
    return Venda(
        id=model.id,
        empresa_id=model.empresa_id,
        cliente_id=model.cliente_id,
        numero=model.numero,
        status=StatusVenda(model.status),
        data_venda=model.data_venda,
        observacao=model.observacao,
        itens=itens,
        total=model.total,
        confirmada_em=model.confirmada_em,
        confirmada_por=model.confirmada_por,
        cancelada_em=model.cancelada_em,
        cancelada_por=model.cancelada_por,
        motivo_cancelamento=model.motivo_cancelamento,
        criado_em=model.criado_em,
        atualizado_em=model.atualizado_em,
        versao=model.versao,
    )


def _novos_itens(venda: Venda) -> list[ItemVendaModel]:
    return [
        ItemVendaModel(
            id=item.id,
            empresa_id=venda.empresa_id,
            venda_id=venda.id,
            item_catalogo_id=item.item_catalogo_id,
            ordem=item.ordem,
            codigo=item.codigo,
            nome=item.nome,
            tipo=item.tipo,
            unidade=item.unidade,
            quantidade=item.quantidade,
            preco_unitario=item.preco_unitario,
            total=item.total,
            criado_em=venda.atualizado_em,
            atualizado_em=venda.atualizado_em,
        )
        for item in venda.itens
    ]


class SqlAlchemyVendaRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def get(self, empresa_id: UUID, venda_id: UUID, *, for_update: bool = False) -> Venda | None:
        statement = select(VendaModel).where(
            VendaModel.id == venda_id, VendaModel.empresa_id == empresa_id
        )
        if for_update:
            statement = statement.with_for_update().execution_options(populate_existing=True)
        model = self._session.scalar(statement)
        if model is None:
            return None
        itens = self._session.scalars(
            select(ItemVendaModel)
            .where(ItemVendaModel.venda_id == venda_id, ItemVendaModel.empresa_id == empresa_id)
            .order_by(ItemVendaModel.ordem)
        )
        return _to_domain(model, [_item_to_domain(i) for i in itens])

    def search(
        self,
        empresa_id: UUID,
        filtro: FiltroVendas,
        *,
        offset: int,
        limit: int,
        sort_field: str,
        descending: bool,
    ) -> tuple[list[Venda], int]:
        condicoes = [VendaModel.empresa_id == empresa_id]
        if filtro.status is not None:
            condicoes.append(VendaModel.status == filtro.status.value)
        if filtro.cliente_id is not None:
            condicoes.append(VendaModel.cliente_id == filtro.cliente_id)
        if filtro.de is not None:
            condicoes.append(VendaModel.data_venda >= filtro.de)
        if filtro.ate is not None:
            condicoes.append(VendaModel.data_venda <= filtro.ate)
        if filtro.q_informado:
            # RN-14: numero igual OU nome do cliente (ids vindos da porta de `cliente`).
            alternativas = []
            if filtro.q_numero is not None:
                alternativas.append(VendaModel.numero == filtro.q_numero)
            if filtro.q_cliente_ids:
                alternativas.append(VendaModel.cliente_id.in_(filtro.q_cliente_ids))
            condicoes.append(or_(*alternativas) if alternativas else false())

        coluna = _ORDENACAO[sort_field]
        ordem = coluna.desc() if descending else coluna.asc()
        if sort_field == "numero":
            ordem = ordem.nulls_last()  # rascunhos (sem numero) no fim, em qualquer sentido
        total = self._session.scalar(select(func.count()).select_from(VendaModel).where(*condicoes))
        statement = (
            select(VendaModel)
            .where(*condicoes)
            .order_by(ordem, VendaModel.id)  # `id` desempata: paginacao estavel
            .offset(offset)
            .limit(limit)
        )
        return [_to_domain(m, []) for m in self._session.scalars(statement)], int(total or 0)

    def add(self, venda: Venda) -> None:
        self._session.add(
            VendaModel(
                id=venda.id,
                empresa_id=venda.empresa_id,
                cliente_id=venda.cliente_id,
                numero=venda.numero,
                status=venda.status.value,
                data_venda=venda.data_venda,
                observacao=venda.observacao,
                total=venda.total,
                confirmada_em=venda.confirmada_em,
                confirmada_por=venda.confirmada_por,
                cancelada_em=venda.cancelada_em,
                cancelada_por=venda.cancelada_por,
                motivo_cancelamento=venda.motivo_cancelamento,
                criado_em=venda.criado_em,
                atualizado_em=venda.atualizado_em,
            )
        )
        # Sem `relationship`, o ORM nao ordena os INSERTs: a venda vai antes dos itens (FK).
        try:
            self._session.flush()
        except IntegrityError as exc:
            raise _traduzir(exc) from None
        self._session.add_all(_novos_itens(venda))

    def save(self, venda: Venda) -> None:
        model = self._session.get(VendaModel, venda.id)
        if model is None:
            raise LookupError("venda inexistente")
        model.cliente_id = venda.cliente_id
        model.numero = venda.numero
        model.status = venda.status.value
        model.data_venda = venda.data_venda
        model.observacao = venda.observacao
        model.total = venda.total
        model.confirmada_em = venda.confirmada_em
        model.confirmada_por = venda.confirmada_por
        model.cancelada_em = venda.cancelada_em
        model.cancelada_por = venda.cancelada_por
        model.motivo_cancelamento = venda.motivo_cancelamento
        model.atualizado_em = venda.atualizado_em
        try:
            self._session.flush()  # aplica o UPDATE (e o controle otimista) agora
        except IntegrityError as exc:
            raise _traduzir(exc) from None
        except StaleDataError:
            raise VersionConflictError from None
        venda.versao = model.versao

    def substituir_itens(self, venda: Venda) -> None:
        self._session.execute(
            delete(ItemVendaModel)
            .where(
                ItemVendaModel.venda_id == venda.id, ItemVendaModel.empresa_id == venda.empresa_id
            )
            .execution_options(synchronize_session=False)
        )
        self._session.add_all(_novos_itens(venda))
        try:
            self._session.flush()
        except IntegrityError as exc:
            raise _traduzir(exc) from None

    def delete(self, venda: Venda) -> None:
        model = self._session.get(VendaModel, venda.id)
        if model is not None:
            self._session.delete(model)  # os itens saem por ON DELETE CASCADE (so rascunhos)


class SqlAlchemyAuditoriaDaVenda:
    def __init__(self, session: Session) -> None:
        self._session = session

    def registrar(
        self,
        empresa_id: UUID,
        venda_id: UUID,
        acao: str,
        usuario_id: UUID,
        agora: datetime,
        detalhe: str | None = None,
    ) -> None:
        auditoria.registrar(
            self._session,
            empresa_id=empresa_id,
            entidade=ENTIDADE_AUDITORIA,
            entidade_id=venda_id,
            acao=acao,
            usuario_id=usuario_id,
            agora=agora,
            detalhe=detalhe,
        )

    def historico(self, empresa_id: UUID, venda_id: UUID) -> list[HistoricoVenda]:
        registros = auditoria.listar(
            self._session,
            empresa_id=empresa_id,
            entidade=ENTIDADE_AUDITORIA,
            entidade_id=venda_id,
        )
        return [HistoricoVenda(r.acao, r.usuario_id, r.ocorrido_em, r.detalhe) for r in registros]


class SqlAlchemyNumeracaoDaVenda:
    def __init__(self, session: Session) -> None:
        self._session = session

    def proximo_numero(self, empresa_id: UUID) -> int:
        return numeracao.proximo_numero(self._session, empresa_id, TIPO_NUMERACAO)


class SqlAlchemyVendaUnitOfWork:
    """Uma sessao/transacao por caso de uso; sem ``commit`` explicito, faz rollback."""

    def __init__(self, session_factory: sessionmaker[Session]) -> None:
        self._session_factory = session_factory
        self._session: Session | None = None

    def __enter__(self) -> Self:
        self._session = self._session_factory()
        self.vendas = SqlAlchemyVendaRepository(self._session)
        self.auditoria = SqlAlchemyAuditoriaDaVenda(self._session)
        self.numeracao = SqlAlchemyNumeracaoDaVenda(self._session)
        return self

    @property
    def transacao(self) -> Session:
        """A `Session` desta transacao, entregue (opaca) as portas que gravam junto."""
        assert self._session is not None
        return self._session

    def __exit__(self, exc_type: object, exc: object, tb: object) -> None:
        assert self._session is not None
        try:
            if exc_type is not None:
                self._session.rollback()
        finally:
            self._session.close()

    def commit(self) -> None:
        assert self._session is not None
        try:
            self._session.commit()
        except IntegrityError as exc:
            self._session.rollback()
            raise _traduzir(exc) from None
        except StaleDataError:
            self._session.rollback()
            raise VersionConflictError from None

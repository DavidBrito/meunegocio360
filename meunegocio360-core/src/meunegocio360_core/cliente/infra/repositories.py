"""Repositorio e Unit of Work do cliente. Toda consulta filtra por `empresa_id` (RNF-096)."""

from collections.abc import Collection
from typing import Self
from uuid import UUID

from sqlalchemy import exists, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.orm.exc import StaleDataError

from meunegocio360_core.cliente.domain.errors import (
    CustomerDocumentDuplicateError,
    VersionConflictError,
)
from meunegocio360_core.cliente.domain.models import Cliente
from meunegocio360_core.cliente.infra.models import ClienteModel
from meunegocio360_core.shared.busca import (
    contem_sem_acento,
    filtro_nome_ou_documento,
    filtro_situacao,
)
from meunegocio360_core.shared.pessoa import SituacaoFiltro, TipoPessoa

# Restricoes do banco -> erro de negocio (RNF-BE-15: nunca um 500 generico).
_CONSTRAINTS = {"uk_cliente_empresa_documento": CustomerDocumentDuplicateError}

# Campos de ordenacao permitidos (nome do contrato -> coluna). `nome` usa a collation ci_ai.
_ORDENACAO = {"nome": ClienteModel.nome, "criadoEm": ClienteModel.criado_em}


def _traduzir(exc: IntegrityError) -> Exception:
    constraint = getattr(getattr(exc.orig, "diag", None), "constraint_name", None)
    erro = _CONSTRAINTS.get(constraint)
    return erro() if erro else exc


def _to_domain(model: ClienteModel) -> Cliente:
    return Cliente(
        id=model.id,
        empresa_id=model.empresa_id,
        tipo_pessoa=TipoPessoa(model.tipo_pessoa),
        nome=model.nome,
        documento=model.documento,
        email=model.email,
        telefone=model.telefone,
        ativo=model.ativo,
        criado_em=model.criado_em,
        atualizado_em=model.atualizado_em,
        versao=model.versao,
    )


class SqlAlchemyClienteRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def get(
        self, empresa_id: UUID, cliente_id: UUID, *, for_update: bool = False
    ) -> Cliente | None:
        statement = select(ClienteModel).where(
            ClienteModel.id == cliente_id, ClienteModel.empresa_id == empresa_id
        )
        if for_update:
            statement = statement.with_for_update().execution_options(populate_existing=True)
        model = self._session.scalar(statement)
        return _to_domain(model) if model else None

    def get_many(self, empresa_id: UUID, ids: Collection[UUID]) -> list[Cliente]:
        if not ids:
            return []
        statement = select(ClienteModel).where(
            ClienteModel.empresa_id == empresa_id, ClienteModel.id.in_(ids)
        )
        return [_to_domain(m) for m in self._session.scalars(statement)]

    def ids_por_nome(self, empresa_id: UUID, texto: str) -> list[UUID]:
        statement = select(ClienteModel.id).where(
            ClienteModel.empresa_id == empresa_id, contem_sem_acento(ClienteModel.nome, texto)
        )
        return list(self._session.scalars(statement))

    def documento_exists(
        self, empresa_id: UUID, documento: str, *, excluding: UUID | None = None
    ) -> bool:
        condition = (ClienteModel.empresa_id == empresa_id) & (ClienteModel.documento == documento)
        if excluding is not None:
            condition = condition & (ClienteModel.id != excluding)
        return bool(self._session.scalar(select(exists().where(condition))))

    def search(
        self,
        empresa_id: UUID,
        *,
        q: str | None,
        situacao: SituacaoFiltro,
        offset: int,
        limit: int,
        sort_field: str,
        descending: bool,
    ) -> tuple[list[Cliente], int]:
        # RN-07 (situacao) e RN-08 (nome "contem" sem acento/caixa ou prefixo do documento).
        filtros = (
            filtro_situacao(ClienteModel.ativo, situacao),
            filtro_nome_ou_documento(ClienteModel.nome, ClienteModel.documento, q),
        )
        condicoes = [ClienteModel.empresa_id == empresa_id, *(f for f in filtros if f is not None)]

        coluna = _ORDENACAO[sort_field]
        ordem = coluna.desc() if descending else coluna.asc()
        total = self._session.scalar(
            select(func.count()).select_from(ClienteModel).where(*condicoes)
        )
        statement = (
            select(ClienteModel)
            .where(*condicoes)
            .order_by(ordem, ClienteModel.id)  # `id` desempata: paginacao estavel
            .offset(offset)
            .limit(limit)
        )
        return [_to_domain(m) for m in self._session.scalars(statement)], int(total or 0)

    def add(self, cliente: Cliente) -> None:
        self._session.add(
            ClienteModel(
                id=cliente.id,
                empresa_id=cliente.empresa_id,
                tipo_pessoa=cliente.tipo_pessoa.value,
                nome=cliente.nome,
                documento=cliente.documento,
                email=cliente.email,
                telefone=cliente.telefone,
                ativo=cliente.ativo,
                criado_em=cliente.criado_em,
                atualizado_em=cliente.atualizado_em,
            )
        )

    def save(self, cliente: Cliente) -> None:
        model = self._session.get(ClienteModel, cliente.id)
        if model is None:
            raise LookupError("cliente inexistente")
        model.tipo_pessoa = cliente.tipo_pessoa.value
        model.nome = cliente.nome
        model.documento = cliente.documento
        model.email = cliente.email
        model.telefone = cliente.telefone
        model.ativo = cliente.ativo
        model.atualizado_em = cliente.atualizado_em
        try:
            self._session.flush()  # aplica o UPDATE (e o controle otimista) agora
        except IntegrityError as exc:
            raise _traduzir(exc) from None
        except StaleDataError:
            raise VersionConflictError from None
        cliente.versao = model.versao

    def delete(self, cliente: Cliente) -> None:
        model = self._session.get(ClienteModel, cliente.id)
        if model is not None:
            self._session.delete(model)


class SqlAlchemyClienteUnitOfWork:
    """Uma sessao/transacao por caso de uso; sem ``commit`` explicito, faz rollback."""

    def __init__(self, session_factory: sessionmaker[Session]) -> None:
        self._session_factory = session_factory
        self._session: Session | None = None

    def __enter__(self) -> Self:
        self._session = self._session_factory()
        self.clientes = SqlAlchemyClienteRepository(self._session)
        return self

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

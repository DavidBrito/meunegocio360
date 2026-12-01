"""Repositorio e Unit of Work do fornecedor. Toda consulta filtra por `empresa_id` (RNF-096)."""

from typing import Self
from uuid import UUID

from sqlalchemy import exists, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.orm.exc import StaleDataError

from meunegocio360_core.fornecedor.domain.errors import (
    SupplierDocumentDuplicateError,
    VersionConflictError,
)
from meunegocio360_core.fornecedor.domain.models import Fornecedor
from meunegocio360_core.fornecedor.infra.models import FornecedorModel
from meunegocio360_core.shared.busca import filtro_nome_ou_documento, filtro_situacao
from meunegocio360_core.shared.pessoa import SituacaoFiltro, TipoPessoa

# Restricoes do banco -> erro de negocio (RNF-BE-15: nunca um 500 generico).
_CONSTRAINTS = {"uk_fornecedor_empresa_documento": SupplierDocumentDuplicateError}

# Campos de ordenacao permitidos (nome do contrato -> coluna). `nome` usa a collation ci_ai.
_ORDENACAO = {"nome": FornecedorModel.nome, "criadoEm": FornecedorModel.criado_em}


def _traduzir(exc: IntegrityError) -> Exception:
    constraint = getattr(getattr(exc.orig, "diag", None), "constraint_name", None)
    erro = _CONSTRAINTS.get(constraint)
    return erro() if erro else exc


def _to_domain(model: FornecedorModel) -> Fornecedor:
    return Fornecedor(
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


class SqlAlchemyFornecedorRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def get(
        self, empresa_id: UUID, fornecedor_id: UUID, *, for_update: bool = False
    ) -> Fornecedor | None:
        statement = select(FornecedorModel).where(
            FornecedorModel.id == fornecedor_id, FornecedorModel.empresa_id == empresa_id
        )
        if for_update:
            statement = statement.with_for_update().execution_options(populate_existing=True)
        model = self._session.scalar(statement)
        return _to_domain(model) if model else None

    def documento_exists(
        self, empresa_id: UUID, documento: str, *, excluding: UUID | None = None
    ) -> bool:
        condition = (FornecedorModel.empresa_id == empresa_id) & (
            FornecedorModel.documento == documento
        )
        if excluding is not None:
            condition = condition & (FornecedorModel.id != excluding)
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
    ) -> tuple[list[Fornecedor], int]:
        # RF-BE-003 RN-07 e RN-08, via RN-01: situacao; nome "contem" sem acento/caixa ou
        # prefixo do documento.
        filtros = (
            filtro_situacao(FornecedorModel.ativo, situacao),
            filtro_nome_ou_documento(FornecedorModel.nome, FornecedorModel.documento, q),
        )
        condicoes = [
            FornecedorModel.empresa_id == empresa_id,
            *(f for f in filtros if f is not None),
        ]

        coluna = _ORDENACAO[sort_field]
        ordem = coluna.desc() if descending else coluna.asc()
        total = self._session.scalar(
            select(func.count()).select_from(FornecedorModel).where(*condicoes)
        )
        statement = (
            select(FornecedorModel)
            .where(*condicoes)
            .order_by(ordem, FornecedorModel.id)  # `id` desempata: paginacao estavel
            .offset(offset)
            .limit(limit)
        )
        return [_to_domain(m) for m in self._session.scalars(statement)], int(total or 0)

    def add(self, fornecedor: Fornecedor) -> None:
        self._session.add(
            FornecedorModel(
                id=fornecedor.id,
                empresa_id=fornecedor.empresa_id,
                tipo_pessoa=fornecedor.tipo_pessoa.value,
                nome=fornecedor.nome,
                documento=fornecedor.documento,
                email=fornecedor.email,
                telefone=fornecedor.telefone,
                ativo=fornecedor.ativo,
                criado_em=fornecedor.criado_em,
                atualizado_em=fornecedor.atualizado_em,
            )
        )

    def save(self, fornecedor: Fornecedor) -> None:
        model = self._session.get(FornecedorModel, fornecedor.id)
        if model is None:
            raise LookupError("fornecedor inexistente")
        model.tipo_pessoa = fornecedor.tipo_pessoa.value
        model.nome = fornecedor.nome
        model.documento = fornecedor.documento
        model.email = fornecedor.email
        model.telefone = fornecedor.telefone
        model.ativo = fornecedor.ativo
        model.atualizado_em = fornecedor.atualizado_em
        try:
            self._session.flush()  # aplica o UPDATE (e o controle otimista) agora
        except IntegrityError as exc:
            raise _traduzir(exc) from None
        except StaleDataError:
            raise VersionConflictError from None
        fornecedor.versao = model.versao

    def delete(self, fornecedor: Fornecedor) -> None:
        model = self._session.get(FornecedorModel, fornecedor.id)
        if model is not None:
            self._session.delete(model)


class SqlAlchemyFornecedorUnitOfWork:
    """Uma sessao/transacao por caso de uso; sem ``commit`` explicito, faz rollback."""

    def __init__(self, session_factory: sessionmaker[Session]) -> None:
        self._session_factory = session_factory
        self._session: Session | None = None

    def __enter__(self) -> Self:
        self._session = self._session_factory()
        self.fornecedores = SqlAlchemyFornecedorRepository(self._session)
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

"""Repositorios e Unit of Work do catalogo. Toda consulta filtra por `empresa_id` (RNF-096)."""

from typing import Self
from uuid import UUID

from sqlalchemy import Select, exists, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.orm.exc import StaleDataError

from meunegocio360_core.catalogo.domain.errors import (
    CategoryInUseError,
    CategoryInvalidError,
    CategoryNameDuplicateError,
    ItemCodeDuplicateError,
    VersionConflictError,
)
from meunegocio360_core.catalogo.domain.models import (
    Categoria,
    CategoriaResumo,
    FiltroItens,
    ItemCatalogo,
    TipoItem,
)
from meunegocio360_core.catalogo.infra.models import CategoriaModel, ItemCatalogoModel
from meunegocio360_core.shared.busca import contem_sem_acento, filtro_situacao
from meunegocio360_core.shared.pessoa import SituacaoFiltro

# Restricoes do banco -> erro de negocio (RNF-BE-15: nunca um 500 generico). A FK do item
# para a categoria so falha aqui se a categoria sumiu entre a validacao e a gravacao.
_CONSTRAINTS = {
    "uk_categoria_empresa_nome": CategoryNameDuplicateError,
    "uk_item_catalogo_empresa_codigo": ItemCodeDuplicateError,
    "fk_item_catalogo_categoria": CategoryInvalidError,
}

# Campos de ordenacao permitidos (nome do contrato -> coluna). `nome` usa a collation ci_ai.
_ORDENACAO_ITENS = {
    "nome": ItemCatalogoModel.nome,
    "preco": ItemCatalogoModel.preco,
    "criadoEm": ItemCatalogoModel.criado_em,
}


def _constraint(exc: IntegrityError) -> str | None:
    return getattr(getattr(exc.orig, "diag", None), "constraint_name", None)


def _traduzir(exc: IntegrityError) -> Exception:
    erro = _CONSTRAINTS.get(_constraint(exc))
    return erro() if erro else exc


def _categoria_to_domain(model: CategoriaModel) -> Categoria:
    return Categoria(
        id=model.id,
        empresa_id=model.empresa_id,
        nome=model.nome,
        ativo=model.ativo,
        criado_em=model.criado_em,
        atualizado_em=model.atualizado_em,
        versao=model.versao,
    )


def _item_to_domain(model: ItemCatalogoModel, nome_categoria: str | None) -> ItemCatalogo:
    categoria = (
        CategoriaResumo(id=model.categoria_id, nome=nome_categoria)
        if model.categoria_id is not None and nome_categoria is not None
        else None
    )
    return ItemCatalogo(
        id=model.id,
        empresa_id=model.empresa_id,
        tipo=TipoItem(model.tipo),
        codigo=model.codigo,
        nome=model.nome,
        descricao=model.descricao,
        unidade=model.unidade,
        preco=model.preco,
        categoria=categoria,
        ativo=model.ativo,
        criado_em=model.criado_em,
        atualizado_em=model.atualizado_em,
        versao=model.versao,
    )


def _flush(session: Session) -> None:
    """Aplica o INSERT/UPDATE agora, traduzindo restricoes e o controle otimista."""
    try:
        session.flush()
    except IntegrityError as exc:
        raise _traduzir(exc) from None
    except StaleDataError:
        raise VersionConflictError from None


class SqlAlchemyCategoriaRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def get(
        self,
        empresa_id: UUID,
        categoria_id: UUID,
        *,
        for_update: bool = False,
        for_share: bool = False,
    ) -> Categoria | None:
        statement = select(CategoriaModel).where(
            CategoriaModel.id == categoria_id, CategoriaModel.empresa_id == empresa_id
        )
        if for_update or for_share:
            statement = statement.with_for_update(read=for_share and not for_update)
            statement = statement.execution_options(populate_existing=True)
        model = self._session.scalar(statement)
        return _categoria_to_domain(model) if model else None

    def nome_exists(self, empresa_id: UUID, nome: str, *, excluding: UUID | None = None) -> bool:
        # `=` usa a collation ci_ai da coluna: sem caixa e sem acento (RN-06).
        condition = (CategoriaModel.empresa_id == empresa_id) & (CategoriaModel.nome == nome)
        if excluding is not None:
            condition = condition & (CategoriaModel.id != excluding)
        return bool(self._session.scalar(select(exists().where(condition))))

    def search(
        self,
        empresa_id: UUID,
        *,
        q: str | None,
        situacao: SituacaoFiltro,
        offset: int,
        limit: int,
        descending: bool,
    ) -> tuple[list[Categoria], int]:
        texto = (q or "").strip()
        filtros = (
            filtro_situacao(CategoriaModel.ativo, situacao),
            contem_sem_acento(CategoriaModel.nome, texto) if texto else None,
        )
        condicoes = [
            CategoriaModel.empresa_id == empresa_id,
            *(f for f in filtros if f is not None),
        ]
        total = self._session.scalar(
            select(func.count()).select_from(CategoriaModel).where(*condicoes)
        )
        ordem = CategoriaModel.nome.desc() if descending else CategoriaModel.nome.asc()
        statement = (
            select(CategoriaModel)
            .where(*condicoes)
            .order_by(ordem, CategoriaModel.id)  # `id` desempata: paginacao estavel
            .offset(offset)
            .limit(limit)
        )
        return [_categoria_to_domain(m) for m in self._session.scalars(statement)], int(total or 0)

    def add(self, categoria: Categoria) -> None:
        self._session.add(
            CategoriaModel(
                id=categoria.id,
                empresa_id=categoria.empresa_id,
                nome=categoria.nome,
                ativo=categoria.ativo,
                criado_em=categoria.criado_em,
                atualizado_em=categoria.atualizado_em,
            )
        )

    def save(self, categoria: Categoria) -> None:
        model = self._session.get(CategoriaModel, categoria.id)
        if model is None:
            raise LookupError("categoria inexistente")
        model.nome = categoria.nome
        model.ativo = categoria.ativo
        model.atualizado_em = categoria.atualizado_em
        _flush(self._session)
        categoria.versao = model.versao

    def delete(self, categoria: Categoria) -> None:
        model = self._session.get(CategoriaModel, categoria.id)
        if model is None:
            return
        self._session.delete(model)
        try:
            self._session.flush()
        except IntegrityError as exc:
            # A FK RESTRICT recusou: um item passou a usar a categoria (RN-06).
            if _constraint(exc) == "fk_item_catalogo_categoria":
                raise CategoryInUseError(None) from None
            raise


class SqlAlchemyItemRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    @staticmethod
    def _com_categoria() -> Select[tuple[ItemCatalogoModel, str | None]]:
        """Item e o nome da categoria (`categoria {id, nome}` na resposta)."""
        return select(ItemCatalogoModel, CategoriaModel.nome).outerjoin(
            CategoriaModel, ItemCatalogoModel.categoria_id == CategoriaModel.id
        )

    def get(
        self, empresa_id: UUID, item_id: UUID, *, for_update: bool = False
    ) -> ItemCatalogo | None:
        statement = self._com_categoria().where(
            ItemCatalogoModel.id == item_id, ItemCatalogoModel.empresa_id == empresa_id
        )
        if for_update:
            # Trava so o item (o lado anulavel do outer join nao pode ser travado).
            statement = statement.with_for_update(of=ItemCatalogoModel).execution_options(
                populate_existing=True
            )
        linha = self._session.execute(statement).first()
        return _item_to_domain(linha[0], linha[1]) if linha else None

    def codigo_exists(
        self, empresa_id: UUID, codigo: str, *, excluding: UUID | None = None
    ) -> bool:
        condition = (ItemCatalogoModel.empresa_id == empresa_id) & (
            ItemCatalogoModel.codigo == codigo
        )
        if excluding is not None:
            condition = condition & (ItemCatalogoModel.id != excluding)
        return bool(self._session.scalar(select(exists().where(condition))))

    def contar_por_categoria(self, empresa_id: UUID, categoria_id: UUID) -> int:
        total = self._session.scalar(
            select(func.count())
            .select_from(ItemCatalogoModel)
            .where(
                ItemCatalogoModel.empresa_id == empresa_id,
                ItemCatalogoModel.categoria_id == categoria_id,
            )
        )
        return int(total or 0)

    def search(
        self,
        empresa_id: UUID,
        filtro: FiltroItens,
        *,
        offset: int,
        limit: int,
        sort_field: str,
        descending: bool,
    ) -> tuple[list[ItemCatalogo], int]:
        condicoes = [ItemCatalogoModel.empresa_id == empresa_id]
        situacao = filtro_situacao(ItemCatalogoModel.ativo, filtro.situacao)
        if situacao is not None:
            condicoes.append(situacao)
        if filtro.tipo is not None:
            # Igualdade exata (RN-08): PRODUTO nunca traz SERVICO nem um tipo futuro.
            condicoes.append(ItemCatalogoModel.tipo == filtro.tipo.value)
        if filtro.categoria_id is not None:
            condicoes.append(ItemCatalogoModel.categoria_id == filtro.categoria_id)
        texto = (filtro.q or "").strip()
        if texto:
            # RN-10: nome OU codigo, "contem", sem caixa e sem acento.
            condicoes.append(
                or_(
                    contem_sem_acento(ItemCatalogoModel.nome, texto),
                    contem_sem_acento(ItemCatalogoModel.codigo, texto),
                )
            )

        coluna = _ORDENACAO_ITENS[sort_field]
        ordem = coluna.desc() if descending else coluna.asc()
        total = self._session.scalar(
            select(func.count()).select_from(ItemCatalogoModel).where(*condicoes)
        )
        statement = (
            self._com_categoria()
            .where(*condicoes)
            .order_by(ordem, ItemCatalogoModel.id)  # `id` desempata: paginacao estavel
            .offset(offset)
            .limit(limit)
        )
        itens = [_item_to_domain(m, nome) for m, nome in self._session.execute(statement)]
        return itens, int(total or 0)

    def add(self, item: ItemCatalogo) -> None:
        # `estoque_minimo` nao e informado: vale o padrao do banco (0), RN-07.
        self._session.add(
            ItemCatalogoModel(
                id=item.id,
                empresa_id=item.empresa_id,
                categoria_id=item.categoria.id if item.categoria else None,
                tipo=item.tipo.value,
                codigo=item.codigo,
                nome=item.nome,
                descricao=item.descricao,
                unidade=item.unidade,
                preco=item.preco,
                ativo=item.ativo,
                criado_em=item.criado_em,
                atualizado_em=item.atualizado_em,
            )
        )

    def save(self, item: ItemCatalogo) -> None:
        model = self._session.get(ItemCatalogoModel, item.id)
        if model is None:
            raise LookupError("item inexistente")
        # `tipo` e `estoque_minimo` nunca sao alterados por aqui (RN-02, RN-07).
        model.categoria_id = item.categoria.id if item.categoria else None
        model.codigo = item.codigo
        model.nome = item.nome
        model.descricao = item.descricao
        model.unidade = item.unidade
        model.preco = item.preco
        model.ativo = item.ativo
        model.atualizado_em = item.atualizado_em
        _flush(self._session)
        item.versao = model.versao

    def delete(self, item: ItemCatalogo) -> None:
        model = self._session.get(ItemCatalogoModel, item.id)
        if model is not None:
            self._session.delete(model)


class SqlAlchemyCatalogoUnitOfWork:
    """Uma sessao/transacao por caso de uso; sem ``commit`` explicito, faz rollback."""

    def __init__(self, session_factory: sessionmaker[Session]) -> None:
        self._session_factory = session_factory
        self._session: Session | None = None

    def __enter__(self) -> Self:
        self._session = self._session_factory()
        self.categorias = SqlAlchemyCategoriaRepository(self._session)
        self.itens = SqlAlchemyItemRepository(self._session)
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

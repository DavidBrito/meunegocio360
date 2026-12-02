import Button from 'react-bootstrap/Button'
import Col from 'react-bootstrap/Col'
import Form from 'react-bootstrap/Form'
import { Link, useLocation } from 'react-router'
import {
  AvisoAcao,
  ModaisAcao,
} from '../../../shared/cadastro/AcoesRegistro.jsx'
import ListaConteudo from '../../../shared/cadastro/ListaConteudo.jsx'
import { useAcoesRegistro } from '../../../shared/cadastro/useAcoesRegistro.js'
import { useUrlFilters } from '../../../shared/lib/useUrlFilters.js'
import ListToolbar from '../../../shared/ui/ListToolbar.jsx'
import { AcessoNegadoPage } from '../../auth'
import ItensLista from '../components/ItensLista.jsx'
import { CATEGORIA, ITEM } from '../config.js'
import { TIPOS_ITEM } from '../tipos.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// Filtros próprios do catálogo, na URL (RNF-FE-27): `?tipo=&categoriaId=`. Valor inválido é ignorado.
const EXTRAS = {
  tipo: { padrao: '', validar: (v) => Object.values(TIPOS_ITEM).includes(v) },
  categoriaId: { padrao: '', validar: (v) => UUID.test(v) },
}
const FILTRO_CATEGORIAS = { situacao: 'ATIVO', pagina: 1, tamanho: 100 }

/**
 * `/catalogo` (RF-FE-005): busca por nome ou código, filtros por tipo, categoria e situação, e
 * paginação, todos na URL e aplicados no servidor.
 */
export default function CatalogoPage() {
  const location = useLocation()
  const { filtros, atualizar, limpar } = useUrlFilters({ extras: EXTRAS })
  const consulta = ITEM.hooks.useBusca({
    q: filtros.q,
    situacao: filtros.situacao,
    pagina: filtros.pagina,
    filtros: { tipo: filtros.tipo, categoriaId: filtros.categoriaId },
  })
  const categorias = CATEGORIA.hooks.useBusca(FILTRO_CATEGORIAS)
  const registros = consulta.data?.content ?? []
  const acoes = useAcoesRegistro(ITEM, {
    mensagemInicial: location.state?.mensagem,
    // Excluiu o último item de uma página que não é a primeira: volta uma página.
    aoExcluido: () => {
      if (registros.length === 1 && filtros.pagina > 1)
        atualizar({ pagina: filtros.pagina - 1 }, { substituir: true })
    },
  })

  if (acoes.negado || consulta.error?.code === 'ACCESS_DENIED')
    return <AcessoNegadoPage />

  const ativas = categorias.data?.content ?? []
  // Categoria da URL que não está entre as ativas (ex.: foi inativada): continua visível no filtro.
  // "(inativa)" só depois que as categorias carregaram; antes, o rótulo é neutro.
  const naoAtiva =
    filtros.categoriaId && !ativas.some((c) => c.id === filtros.categoriaId)
  const opcoesCategoria = naoAtiva
    ? [
        ...ativas,
        {
          id: filtros.categoriaId,
          nome: categorias.isSuccess
            ? 'Categoria selecionada (inativa)'
            : 'Categoria selecionada',
        },
      ]
    : ativas
  const comFiltro =
    filtros.q !== '' ||
    filtros.situacao !== 'ATIVO' ||
    filtros.tipo !== '' ||
    filtros.categoriaId !== ''

  return (
    <>
      <title>Catálogo — MeuNegócio360</title>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h2 mb-0">Catálogo</h1>
        <div className="d-flex flex-wrap gap-2">
          <Button as={Link} to={CATEGORIA.rota} variant="outline-dark">
            Gerenciar categorias
          </Button>
          <Button as={Link} to={`${ITEM.rota}/novo`} variant="primary">
            Novo item
          </Button>
        </div>
      </div>

      <AvisoAcao acoes={acoes} />

      <ListToolbar
        q={filtros.q}
        situacao={filtros.situacao}
        rotuloBusca="Buscar por nome ou código"
        maxLengthBusca={150}
        aoBuscar={(q) => atualizar({ q }, { substituir: true })}
        aoMudarSituacao={(valor) => atualizar({ situacao: valor })}
      >
        <Col xs={12} md={4}>
          <Form.Label htmlFor="filtro-tipo">Tipo</Form.Label>
          <Form.Select
            id="filtro-tipo"
            value={filtros.tipo}
            onChange={(e) => atualizar({ tipo: e.target.value })}
          >
            <option value="">Todos</option>
            <option value={TIPOS_ITEM.PRODUTO}>Produtos</option>
            <option value={TIPOS_ITEM.SERVICO}>Serviços</option>
          </Form.Select>
        </Col>
        <Col xs={12} md={4}>
          <Form.Label htmlFor="filtro-categoria">Categoria</Form.Label>
          <Form.Select
            id="filtro-categoria"
            value={filtros.categoriaId}
            onChange={(e) => atualizar({ categoriaId: e.target.value })}
          >
            <option value="">Sem filtro</option>
            {opcoesCategoria.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nome}
              </option>
            ))}
          </Form.Select>
          {categorias.isError && (
            <Form.Text className="text-danger" role="alert">
              Não foi possível carregar as categorias.{' '}
              <Button
                variant="link"
                size="sm"
                className="p-0 align-baseline"
                onClick={() => categorias.refetch()}
              >
                Tentar novamente
              </Button>
            </Form.Text>
          )}
        </Col>
      </ListToolbar>

      <ListaConteudo
        consulta={consulta}
        pagina={filtros.pagina}
        aoMudarPagina={(pagina) => atualizar({ pagina })}
        aoIrParaPrimeira={() => atualizar({ pagina: 1 }, { substituir: true })}
        comFiltro={comFiltro}
        aoLimpar={limpar}
        textos={{
          erro: 'Não foi possível carregar o catálogo.',
          vazioComFiltro: 'Nenhum item encontrado para os filtros aplicados.',
          vazioSemFiltro:
            'O catálogo está vazio. Cadastre o primeiro produto ou serviço.',
        }}
        acaoVazia={
          <Button as={Link} to={`${ITEM.rota}/novo`} variant="primary">
            Novo item
          </Button>
        }
      >
        {(lista) => (
          <ItensLista
            itens={lista}
            aoInativar={acoes.pedirInativacao}
            aoReativar={(item) => acoes.alterarSituacao(item, true)}
            aoExcluir={acoes.pedirExclusao}
            desabilitado={acoes.ocupado}
          />
        )}
      </ListaConteudo>

      <ModaisAcao config={ITEM} acoes={acoes} />
    </>
  )
}

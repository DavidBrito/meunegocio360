import { criarApiCadastro } from '../../shared/cadastro/api.js'
import { criarHooksCadastro } from '../../shared/cadastro/hooks.js'

const apiItens = criarApiCadastro('itens-catalogo')
const apiCategorias = criarApiCadastro('categorias')

/** Itens do catálogo para os componentes de `shared/cadastro` (RF-FE-005). */
export const ITEM = {
  chave: 'item',
  rota: '/catalogo',
  singular: 'item',
  plural: 'itens',
  Singular: 'Item',
  Plural: 'Itens',
  codigos: {
    naoEncontrado: 'ITEM_NOT_FOUND',
    duplicado: 'ITEM_CODE_DUPLICATE',
    historico: 'ITEM_HAS_HISTORY',
  },
  msgHistorico:
    'Este item possui vendas ou compras vinculadas e não pode ser excluído. Você pode inativá-lo.',
  api: apiItens,
  hooks: criarHooksCadastro({ recurso: 'itens-catalogo', api: apiItens }),
}

/**
 * Categorias (gestão mínima). As mutações também invalidam o cache dos itens, que exibem o nome
 * da categoria (ponto de atenção do RF-FE-005).
 */
export const CATEGORIA = {
  chave: 'categoria',
  rota: '/catalogo/categorias',
  genero: 'f',
  singular: 'categoria',
  plural: 'categorias',
  Singular: 'Categoria',
  Plural: 'Categorias',
  codigos: {
    naoEncontrado: 'CATEGORY_NOT_FOUND',
    duplicado: 'CATEGORY_NAME_DUPLICATE',
    historico: 'CATEGORY_IN_USE',
  },
  msgHistorico:
    'Esta categoria possui itens vinculados e não pode ser excluída. Você pode inativá-la.',
  api: apiCategorias,
  hooks: criarHooksCadastro({
    recurso: 'categorias',
    api: apiCategorias,
    invalidar: [['itens-catalogo']],
  }),
}

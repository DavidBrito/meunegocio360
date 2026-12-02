import { criarApiCadastro } from '../../shared/cadastro/api.js'
import { criarHooksCadastro } from '../../shared/cadastro/hooks.js'

const api = criarApiCadastro('fornecedores')

/** Configuração do cadastro de fornecedores para os componentes de `shared/cadastro` (RF-FE-004). */
export const FORNECEDOR = {
  chave: 'fornecedor', // prefixo de ids e rótulos de acessibilidade
  rota: '/fornecedores',
  singular: 'fornecedor',
  plural: 'fornecedores',
  Singular: 'Fornecedor',
  Plural: 'Fornecedores',
  codigos: {
    naoEncontrado: 'SUPPLIER_NOT_FOUND',
    duplicado: 'SUPPLIER_DOCUMENT_DUPLICATE',
    historico: 'SUPPLIER_HAS_HISTORY',
  },
  msgHistorico:
    'Este fornecedor possui pedidos de compra ou contas a pagar vinculados e não pode ser excluído. Você pode inativá-lo.',
  api,
  hooks: criarHooksCadastro({ recurso: 'fornecedores', api }),
}

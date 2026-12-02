import { criarApiCadastro } from '../../shared/cadastro/api.js'
import { criarHooksCadastro } from '../../shared/cadastro/hooks.js'

const api = criarApiCadastro('clientes')

/** Configuração do cadastro de clientes para os componentes de `shared/cadastro` (RF-FE-003). */
export const CLIENTE = {
  chave: 'cliente', // prefixo de ids e rótulos de acessibilidade
  rota: '/clientes',
  singular: 'cliente',
  plural: 'clientes',
  Singular: 'Cliente',
  Plural: 'Clientes',
  codigos: {
    naoEncontrado: 'CUSTOMER_NOT_FOUND',
    duplicado: 'CUSTOMER_DOCUMENT_DUPLICATE',
    historico: 'CUSTOMER_HAS_HISTORY',
  },
  msgHistorico:
    'Este cliente possui vendas ou ordens de serviço vinculadas e não pode ser excluído. Você pode inativá-lo.',
  api,
  hooks: criarHooksCadastro({ recurso: 'clientes', api }),
}

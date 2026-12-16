import { PERFIS, TODOS_OS_PERFIS } from '../shared/lib/perfis.js'

/**
 * Configuração central do menu (RF-FE-006): única fonte de itens, rotas e perfis (RNF-FE-16:
 * só UX; a autorização real é da guarda de rota e do backend). Cada RF de módulo acrescenta
 * aqui o seu item (Fornecedores, Catálogo e Vendas entram com RF-FE-004, RF-FE-005 e RF-FE-007).
 */
export const navigationItems = [
  { rotulo: 'Início', to: '/', perfis: TODOS_OS_PERFIS },
  {
    rotulo: 'Clientes',
    to: '/clientes',
    perfis: [PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL],
  },
  {
    rotulo: 'Fornecedores',
    to: '/fornecedores',
    perfis: [PERFIS.ADMIN, PERFIS.OPERADOR_FINANCEIRO],
  },
  {
    rotulo: 'Catálogo',
    to: '/catalogo',
    perfis: [PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL],
  },
  {
    rotulo: 'Vendas',
    to: '/vendas',
    perfis: [PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL],
  },
  { rotulo: 'Empresa', to: '/empresa', perfis: TODOS_OS_PERFIS },
]

const ITEM_CADASTRAR_EMPRESA = {
  rotulo: 'Cadastrar empresa',
  to: '/empresa/cadastro',
}

/**
 * Itens visíveis ao perfil. Itens que o perfil não pode usar não são exibidos. Sem empresa
 * ativa, o ADMIN vê só "Cadastrar empresa" e os demais perfis não veem itens.
 */
export function itensDeNavegacao(perfil, empresaAtiva) {
  if (!empresaAtiva)
    return perfil === PERFIS.ADMIN ? [ITEM_CADASTRAR_EMPRESA] : []
  return navigationItems.filter((item) => item.perfis.includes(perfil))
}

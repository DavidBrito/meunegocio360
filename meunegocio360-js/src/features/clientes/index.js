// API pública da feature (RNF-FE-01): outras partes do app importam só daqui.
import { lazy } from 'react'
import { CLIENTE } from './config.js'

export { default as ClienteSelect } from './components/ClienteSelect.jsx'
export const useBuscaClientes = CLIENTE.hooks.useBusca
export { useCliente } from './useCliente.js'

export const ClientesPage = lazy(() => import('./pages/ClientesPage.jsx'))
export const ClienteFormPage = lazy(() => import('./pages/ClienteFormPage.jsx'))
export const ClienteSelectDevPage = lazy(
  () => import('./pages/ClienteSelectDevPage.jsx'),
)

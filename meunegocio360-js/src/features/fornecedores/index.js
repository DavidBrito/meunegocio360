// API pública da feature (RNF-FE-01): outras partes do app importam só daqui.
import { lazy } from 'react'
import { FORNECEDOR } from './config.js'

export { default as FornecedorSelect } from './components/FornecedorSelect.jsx'
export const useBuscaFornecedores = FORNECEDOR.hooks.useBusca

export const FornecedoresPage = lazy(
  () => import('./pages/FornecedoresPage.jsx'),
)
export const FornecedorFormPage = lazy(
  () => import('./pages/FornecedorFormPage.jsx'),
)
export const FornecedorSelectDevPage = lazy(
  () => import('./pages/FornecedorSelectDevPage.jsx'),
)

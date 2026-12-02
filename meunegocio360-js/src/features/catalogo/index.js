// API pública da feature (RNF-FE-01): outras partes do app importam só daqui.
import { lazy } from 'react'
import { ITEM } from './config.js'

export { default as ItemCatalogoSelect } from './components/ItemCatalogoSelect.jsx'
export const useBuscaItens = ITEM.hooks.useBusca

export const CatalogoPage = lazy(() => import('./pages/CatalogoPage.jsx'))
export const ItemFormPage = lazy(() => import('./pages/ItemFormPage.jsx'))
export const CategoriasPage = lazy(() => import('./pages/CategoriasPage.jsx'))
export const ItemSelectDevPage = lazy(
  () => import('./pages/ItemSelectDevPage.jsx'),
)

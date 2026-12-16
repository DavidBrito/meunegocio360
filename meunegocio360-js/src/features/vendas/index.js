// API pública da feature (RNF-FE-01): outras partes do app importam só daqui.
import { lazy } from 'react'

export const VendasPage = lazy(() => import('./pages/VendasPage.jsx'))
export const VendaFormPage = lazy(() => import('./pages/VendaFormPage.jsx'))

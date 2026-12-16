import { createBrowserRouter } from 'react-router'
import {
  LoginPage,
  PublicOnly,
  RequireAuth,
  RequireRole,
} from '../features/auth'
import {
  EmpresaCadastroPage,
  EmpresaPage,
  EmpresaProvider,
  RequireEmpresa,
} from '../features/empresa'
import {
  ClienteFormPage,
  ClientesPage,
  ClienteSelectDevPage,
} from '../features/clientes'
import {
  CatalogoPage,
  CategoriasPage,
  ItemFormPage,
  ItemSelectDevPage,
} from '../features/catalogo'
import {
  FornecedorFormPage,
  FornecedoresPage,
  FornecedorSelectDevPage,
} from '../features/fornecedores'
import { VendaFormPage, VendasPage } from '../features/vendas'
import { PERFIS } from '../shared/lib/perfis.js'
import AppLayout from './AppLayout.jsx'
import { HomePage, NotFoundPage } from './lazyPages.js'
import RootLayout from './RootLayout.jsx'

/*
 * Rotas protegidas: RequireAuth (sessão) -> EmpresaProvider (empresa resolvida) -> AppLayout.
 * /empresa e /empresa/cadastro ficam fora de RequireEmpresa (precisam funcionar sem empresa).
 */
export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      {
        element: <PublicOnly />,
        children: [{ path: '/login', element: <LoginPage /> }],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: (
              <EmpresaProvider>
                <AppLayout />
              </EmpresaProvider>
            ),
            children: [
              { path: '/empresa', element: <EmpresaPage /> },
              {
                element: <RequireRole perfis={[PERFIS.ADMIN]} />,
                children: [
                  {
                    path: '/empresa/cadastro',
                    element: <EmpresaCadastroPage />,
                  },
                ],
              },
              {
                element: <RequireEmpresa />,
                children: [
                  { path: '/', element: <HomePage /> },
                  {
                    // Clientes: ADMIN e OPERADOR_COMERCIAL (RF-FE-003). A guarda de perfil
                    // vem antes de qualquer página: o financeiro não dispara requisições.
                    element: (
                      <RequireRole
                        perfis={[PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL]}
                      />
                    ),
                    children: [
                      { path: '/clientes', element: <ClientesPage /> },
                      { path: '/clientes/novo', element: <ClienteFormPage /> },
                      { path: '/clientes/:id', element: <ClienteFormPage /> },
                      // Rota de apoio do ClienteSelect: SOMENTE em desenvolvimento.
                      ...(import.meta.env.DEV
                        ? [
                            {
                              path: '/dev/cliente-select',
                              element: <ClienteSelectDevPage />,
                            },
                          ]
                        : []),
                    ],
                  },
                  {
                    // Fornecedores: ADMIN e OPERADOR_FINANCEIRO (RF-FE-004), o inverso de
                    // clientes. A guarda de perfil vem antes de qualquer página.
                    element: (
                      <RequireRole
                        perfis={[PERFIS.ADMIN, PERFIS.OPERADOR_FINANCEIRO]}
                      />
                    ),
                    children: [
                      { path: '/fornecedores', element: <FornecedoresPage /> },
                      {
                        path: '/fornecedores/novo',
                        element: <FornecedorFormPage />,
                      },
                      {
                        path: '/fornecedores/:id',
                        element: <FornecedorFormPage />,
                      },
                      // Rota de apoio do FornecedorSelect: SOMENTE em desenvolvimento.
                      ...(import.meta.env.DEV
                        ? [
                            {
                              path: '/dev/fornecedor-select',
                              element: <FornecedorSelectDevPage />,
                            },
                          ]
                        : []),
                    ],
                  },
                  {
                    // Catálogo: ADMIN e OPERADOR_COMERCIAL (RF-FE-005). A guarda de perfil vem
                    // antes de qualquer página: o financeiro não dispara requisições.
                    element: (
                      <RequireRole
                        perfis={[PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL]}
                      />
                    ),
                    children: [
                      { path: '/catalogo', element: <CatalogoPage /> },
                      { path: '/catalogo/novo', element: <ItemFormPage /> },
                      {
                        path: '/catalogo/categorias',
                        element: <CategoriasPage />,
                      },
                      { path: '/catalogo/:id', element: <ItemFormPage /> },
                      // Rota de apoio do ItemCatalogoSelect: SOMENTE em desenvolvimento.
                      ...(import.meta.env.DEV
                        ? [
                            {
                              path: '/dev/item-select',
                              element: <ItemSelectDevPage />,
                            },
                          ]
                        : []),
                    ],
                  },
                  {
                    // Vendas: ADMIN e OPERADOR_COMERCIAL (RF-FE-007). A guarda de perfil vem
                    // antes de qualquer página: o financeiro não dispara requisições.
                    element: (
                      <RequireRole
                        perfis={[PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL]}
                      />
                    ),
                    children: [
                      { path: '/vendas', element: <VendasPage /> },
                      { path: '/vendas/nova', element: <VendaFormPage /> },
                      { path: '/vendas/:id', element: <VendaFormPage /> },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

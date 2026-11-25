import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { listarClientes } from '../api/clientesApi.js'

export const CHAVE_CLIENTES = ['clientes']

/**
 * Busca de clientes: a MESMA para a lista e para o `ClienteSelect` (RF-FE-003), de modo que
 * a busca se comporta igual em todas as telas. O `signal` do TanStack Query cancela a
 * requisição antiga quando os filtros mudam, e `keepPreviousData` mantém a lista anterior
 * na tela enquanto a nova carrega: resposta atrasada nunca sobrescreve a mais recente.
 */
export function useBuscaClientes({
  q = '',
  situacao = 'ATIVO',
  pagina = 1,
  tamanho = 20,
  habilitado = true,
}) {
  return useQuery({
    queryKey: [...CHAVE_CLIENTES, { q, situacao, pagina, tamanho }],
    queryFn: ({ signal }) =>
      listarClientes({ q, situacao, pagina, tamanho, signal }),
    enabled: habilitado,
    placeholderData: keepPreviousData,
  })
}

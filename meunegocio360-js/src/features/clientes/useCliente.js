import { useQuery } from '@tanstack/react-query'
import { CLIENTE } from './config.js'

/** Cliente por id (mesmo cache do formulário de edição); usado para mostrar o nome de um filtro na URL. */
export function useCliente(id) {
  return useQuery({
    queryKey: [...CLIENTE.hooks.CHAVE, 'detalhe', id],
    queryFn: () => CLIENTE.api.obter(id),
    enabled: Boolean(id),
  })
}

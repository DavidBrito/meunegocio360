import { useMutation, useQueryClient } from '@tanstack/react-query'
import * as clientesApi from '../api/clientesApi.js'
import { CHAVE_CLIENTES } from './useBuscaClientes.js'

/**
 * Cadastro (sem `id`) ou edição (com `id`). Na edição, `versao` vem no payload: é a versão que o
 * formulário leu junto com os valores exibidos (RNF-BE-28), e não a do cache, que um refetch em
 * segundo plano pode ter trocado.
 */
export function useSalvarCliente(id = null) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ versao, ...payload }) =>
      id
        ? clientesApi.atualizarCliente({ id, versao, ...payload })
        : clientesApi.cadastrarCliente(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CHAVE_CLIENTES })
    },
  })
}

export function useAlterarSituacaoCliente() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: clientesApi.alterarSituacaoCliente,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CHAVE_CLIENTES })
    },
  })
}

export function useExcluirCliente() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: clientesApi.excluirCliente,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CHAVE_CLIENTES })
    },
  })
}

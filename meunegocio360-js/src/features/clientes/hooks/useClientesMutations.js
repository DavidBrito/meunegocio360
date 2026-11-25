import { useMutation, useQueryClient } from '@tanstack/react-query'
import * as clientesApi from '../api/clientesApi.js'
import { CHAVE_CLIENTES } from './useBuscaClientes.js'

/** Cadastro (sem `cliente`) ou edição (com `cliente`; envia a `versao` lida, RNF-BE-28). */
export function useSalvarCliente(cliente) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) =>
      cliente
        ? clientesApi.atualizarCliente({
            id: cliente.id,
            versao: cliente.versao,
            ...payload,
          })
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

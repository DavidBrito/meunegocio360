import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { vendasApi } from './api/vendasApi.js'

/**
 * Mensagem de sucesso vinda da navegação (`location.state`): depois de lida, o estado é limpo para
 * que um F5 não a mostre de novo.
 */
export function useConsumirMensagem(mensagem) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  useEffect(() => {
    if (mensagem)
      navigate(`${pathname}${search}`, { replace: true, state: null })
  }, [mensagem, navigate, pathname, search])
}

export const CHAVE_VENDAS = ['vendas']
const chaveDetalhe = (id) => [...CHAVE_VENDAS, 'detalhe', id]

/** Lista paginada: o `signal` cancela a busca antiga e a lista anterior fica na tela (RNF-FE-27). */
export function useVendas({ q, status, clienteId, de, ate, pagina }) {
  return useQuery({
    queryKey: [
      ...CHAVE_VENDAS,
      'lista',
      { q, status, clienteId, de, ate, pagina },
    ],
    queryFn: ({ signal }) =>
      vendasApi.listar({ q, status, clienteId, de, ate, pagina, signal }),
    placeholderData: keepPreviousData,
  })
}

export function useVenda(id) {
  return useQuery({
    queryKey: chaveDetalhe(id),
    queryFn: () => vendasApi.obter(id),
    enabled: Boolean(id),
    // O que a pessoa digitou só se perde por escolha dela: nada de recarregar ao voltar à aba.
    refetchOnWindowFocus: false,
  })
}

/**
 * Mutação de venda: ao concluir, as listas são invalidadas e a venda devolvida pelo servidor (fonte
 * da verdade, inclusive o total) vira o cache do detalhe.
 */
function useMutacaoVenda(mutationFn) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (venda) => {
      if (venda?.id) queryClient.setQueryData(chaveDetalhe(venda.id), venda)
      queryClient.invalidateQueries({ queryKey: [...CHAVE_VENDAS, 'lista'] })
    },
  })
}

export const useSalvarVenda = () =>
  useMutacaoVenda(({ id, ...dados }) =>
    id ? vendasApi.atualizar({ id, ...dados }) : vendasApi.criar(dados),
  )
export const useConfirmarVenda = () => useMutacaoVenda(vendasApi.confirmar)
export const useCancelarVenda = () => useMutacaoVenda(vendasApi.cancelar)

export function useExcluirVenda() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: vendasApi.excluir,
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: chaveDetalhe(id) })
      queryClient.invalidateQueries({ queryKey: [...CHAVE_VENDAS, 'lista'] })
    },
  })
}

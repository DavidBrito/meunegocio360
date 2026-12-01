import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

/**
 * Hooks de um cadastro de pessoa com documento (RF-FE-003/004). `useBusca` é a MESMA busca para a
 * lista e para o seletor, de modo que ela se comporta igual em todas as telas. O `signal` do
 * TanStack Query cancela a requisição antiga quando os filtros mudam, e `keepPreviousData` mantém
 * a lista anterior na tela enquanto a nova carrega: resposta atrasada nunca sobrescreve a mais
 * recente.
 *
 * É uma fábrica de hooks: chame-a SÓ no nível do módulo (como nos `config.js` das features), nunca
 * dentro de um componente, ou os hooks perdem a identidade estável (regras de hooks do React).
 */
export function criarHooksCadastro({ recurso, api }) {
  const CHAVE = [recurso]

  function useBusca({
    q = '',
    situacao = 'ATIVO',
    pagina = 1,
    tamanho = 20,
    habilitado = true,
  }) {
    return useQuery({
      queryKey: [...CHAVE, { q, situacao, pagina, tamanho }],
      queryFn: ({ signal }) =>
        api.listar({ q, situacao, pagina, tamanho, signal }),
      enabled: habilitado,
      placeholderData: keepPreviousData,
    })
  }

  function useMutacao(mutationFn) {
    const queryClient = useQueryClient()
    return useMutation({
      mutationFn,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: CHAVE })
      },
    })
  }

  /**
   * Cadastro (sem `id`) ou edição (com `id`). Na edição, `versao` vem no payload: é a versão que o
   * formulário leu junto com os valores exibidos (RNF-BE-28), e não a do cache, que um refetch em
   * segundo plano pode ter trocado.
   */
  function useSalvar(id = null) {
    return useMutacao(({ versao, ...payload }) =>
      id ? api.atualizar({ id, versao, ...payload }) : api.cadastrar(payload),
    )
  }

  const useAlterarSituacao = () => useMutacao(api.alterarSituacao)
  const useExcluir = () => useMutacao(api.excluir)

  return { CHAVE, useBusca, useSalvar, useAlterarSituacao, useExcluir }
}

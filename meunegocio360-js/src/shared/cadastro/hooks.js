import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

const SEM_FILTROS = {}

/**
 * Hooks de um cadastro de pessoa com documento (RF-FE-003/004). `useBusca` é a MESMA busca para a
 * lista e para o seletor, de modo que ela se comporta igual em todas as telas. O `signal` do
 * TanStack Query cancela a requisição antiga quando os filtros mudam, e `keepPreviousData` mantém
 * a lista anterior na tela enquanto a nova carrega: resposta atrasada nunca sobrescreve a mais
 * recente. `filtros` são filtros extras da tela (ex.: `tipo`) e `invalidar` lista chaves de outros
 * caches que as mutações também devem invalidar.
 *
 * É uma fábrica de hooks: chame-a SÓ no nível do módulo (como nos `config.js` das features), nunca
 * dentro de um componente, ou os hooks perdem a identidade estável (regras de hooks do React).
 */
export function criarHooksCadastro({ recurso, api, invalidar = [] }) {
  const CHAVE = [recurso]

  function useBusca({
    q = '',
    situacao = 'ATIVO',
    pagina = 1,
    tamanho = 20,
    filtros = SEM_FILTROS,
    habilitado = true,
  }) {
    return useQuery({
      queryKey: [...CHAVE, { q, situacao, pagina, tamanho, filtros }],
      queryFn: ({ signal }) =>
        api.listar({ q, situacao, pagina, tamanho, filtros, signal }),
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
        // Caches que dependem deste (ex.: os itens exibem o nome da categoria).
        for (const chave of invalidar)
          queryClient.invalidateQueries({ queryKey: chave })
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

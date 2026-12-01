import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'

const SITUACOES = ['ATIVO', 'INATIVO', 'TODOS']

/**
 * Filtros e página da listagem na URL (RNF-FE-27): `?q=&situacao=&page=`. Valores padrão
 * ficam fora da URL. A página na URL é 1-based (a API é 0-based: converta ao chamar a API).
 */
export function useUrlFilters({ situacaoPadrao = 'ATIVO' } = {}) {
  const [params, setParams] = useSearchParams()

  const filtros = useMemo(() => {
    const pagina = Number.parseInt(params.get('page') ?? '1', 10)
    return {
      q: params.get('q') ?? '',
      situacao: SITUACOES.includes(params.get('situacao'))
        ? params.get('situacao')
        : situacaoPadrao, // valor inválido na URL é ignorado, como a página

      pagina: Number.isInteger(pagina) && pagina > 0 ? pagina : 1,
    }
  }, [params, situacaoPadrao])

  const atualizar = useCallback(
    (mudancas, { substituir = false } = {}) => {
      setParams(
        (atuais) => {
          const proximos = new URLSearchParams(atuais)
          const {
            q = proximos.get('q') ?? '',
            situacao = proximos.get('situacao') ?? situacaoPadrao,
            pagina,
          } = mudancas
          const mudouFiltro = 'q' in mudancas || 'situacao' in mudancas
          const paginaFinal = mudouFiltro
            ? 1
            : (pagina ?? Number(proximos.get('page') ?? 1))
          const definir = (chave, valor, padrao) =>
            valor === padrao
              ? proximos.delete(chave)
              : proximos.set(chave, valor)
          definir('q', q, '')
          definir('situacao', situacao, situacaoPadrao)
          definir('page', String(paginaFinal), '1')
          return proximos
        },
        { replace: substituir },
      )
    },
    [setParams, situacaoPadrao],
  )

  const limpar = useCallback(() => setParams({}), [setParams])

  return { filtros, atualizar, limpar }
}

import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'

const SITUACOES = ['ATIVO', 'INATIVO', 'TODOS']

const SEM_EXTRAS = {}

/**
 * Filtros e página da listagem na URL (RNF-FE-27): `?q=&situacao=&page=`. Valores padrão
 * ficam fora da URL. A página na URL é 1-based (a API é 0-based: converta ao chamar a API).
 *
 * `extras` acrescenta filtros próprios da tela (RF-FE-005: `tipo`, `categoriaId`):
 * `{ chave: { padrao: '', validar: (valor) => boolean } }`. Um valor inválido na URL é ignorado,
 * mudar um extra volta à página 1, e o objeto deve ser estável (constante de módulo).
 */
export function useUrlFilters({
  situacaoPadrao = 'ATIVO',
  extras = SEM_EXTRAS,
} = {}) {
  const [params, setParams] = useSearchParams()

  const filtros = useMemo(() => {
    const pagina = Number.parseInt(params.get('page') ?? '1', 10)
    const doExtras = {}
    for (const [chave, { padrao = '', validar }] of Object.entries(extras)) {
      const valor = params.get(chave)
      doExtras[chave] =
        valor !== null && (!validar || validar(valor)) ? valor : padrao
    }
    return {
      q: params.get('q') ?? '',
      situacao: SITUACOES.includes(params.get('situacao'))
        ? params.get('situacao')
        : situacaoPadrao, // valor inválido na URL é ignorado, como a página
      ...doExtras,
      pagina: Number.isInteger(pagina) && pagina > 0 ? pagina : 1,
    }
  }, [params, situacaoPadrao, extras])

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
          const chavesExtras = Object.keys(extras)
          const mudouFiltro =
            'q' in mudancas ||
            'situacao' in mudancas ||
            chavesExtras.some((chave) => chave in mudancas)
          const paginaFinal = mudouFiltro
            ? 1
            : (pagina ?? Number(proximos.get('page') ?? 1))
          const definir = (chave, valor, padrao) =>
            valor === padrao
              ? proximos.delete(chave)
              : proximos.set(chave, valor)
          definir('q', q, '')
          definir('situacao', situacao, situacaoPadrao)
          for (const [chave, { padrao = '' }] of Object.entries(extras))
            definir(
              chave,
              mudancas[chave] ?? proximos.get(chave) ?? padrao,
              padrao,
            )
          definir('page', String(paginaFinal), '1')
          return proximos
        },
        { replace: substituir },
      )
    },
    [setParams, situacaoPadrao, extras],
  )

  const limpar = useCallback(() => setParams({}), [setParams])

  return { filtros, atualizar, limpar }
}

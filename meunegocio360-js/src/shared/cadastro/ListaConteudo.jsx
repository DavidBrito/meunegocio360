import Button from 'react-bootstrap/Button'
import ErrorAlert from '../ui/ErrorAlert.jsx'
import PageLoading from '../ui/PageLoading.jsx'
import Paginacao from '../ui/Paginacao.jsx'

/**
 * Corpo de uma lista de cadastro com os estados obrigatórios (RNF-062): carregamento, erro com
 * **Tentar novamente**, página inexistente, vazio com filtro (**Limpar filtros**), vazio sem filtro
 * (`acaoVazia`) e sucesso (`children(registros)` + paginação). Usado por clientes, fornecedores,
 * itens do catálogo e categorias.
 * `textos = { erro, vazioComFiltro, vazioSemFiltro }`.
 */
export default function ListaConteudo({
  consulta,
  pagina,
  aoMudarPagina,
  aoIrParaPrimeira,
  comFiltro,
  aoLimpar,
  textos,
  acaoVazia,
  children,
}) {
  const dados = consulta.data
  const registros = dados?.content ?? []

  return (
    <div aria-busy={consulta.isFetching}>
      {consulta.isPending ? (
        <PageLoading compacto />
      ) : consulta.isError && !dados ? (
        <ErrorAlert
          acao={{
            rotulo: 'Tentar novamente',
            aoClicar: () => consulta.refetch(),
          }}
        >
          {textos.erro}
        </ErrorAlert>
      ) : registros.length === 0 ? (
        <div className="text-center py-5" role="status">
          {pagina > 1 && dados.totalElements > 0 ? (
            <>
              <p>Esta página não existe.</p>
              <Button variant="outline-dark" onClick={aoIrParaPrimeira}>
                Ir para a primeira página
              </Button>
            </>
          ) : comFiltro ? (
            <>
              <p>{textos.vazioComFiltro}</p>
              <Button variant="outline-dark" onClick={aoLimpar}>
                Limpar filtros
              </Button>
            </>
          ) : (
            <>
              <p>{textos.vazioSemFiltro}</p>
              {acaoVazia}
            </>
          )}
        </div>
      ) : (
        <>
          {consulta.isFetching && (
            <p role="status" className="text-body-secondary small">
              Atualizando…
            </p>
          )}
          {children(registros)}
          <Paginacao
            pagina={pagina}
            totalPaginas={dados.totalPages}
            aoMudar={aoMudarPagina}
          />
        </>
      )}
    </div>
  )
}

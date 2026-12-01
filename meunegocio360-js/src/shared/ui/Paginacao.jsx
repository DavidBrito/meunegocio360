import Pagination from 'react-bootstrap/Pagination'

/**
 * Paginação no servidor (RNF-054). `pagina` é 1-based. Mostra uma janela de páginas ao redor
 * da atual; a atual leva `aria-current="page"` (react-bootstrap `active`).
 */
export default function Paginacao({ pagina, totalPaginas, aoMudar }) {
  if (totalPaginas <= 1) return null
  const inicio = Math.max(1, Math.min(pagina - 2, totalPaginas - 4))
  const fim = Math.min(totalPaginas, inicio + 4)
  const numeros = Array.from({ length: fim - inicio + 1 }, (_, i) => inicio + i)

  return (
    <nav aria-label="Paginação">
      <Pagination className="justify-content-center flex-wrap mb-0">
        <Pagination.Prev
          disabled={pagina <= 1}
          onClick={() => aoMudar(pagina - 1)}
        >
          Anterior
        </Pagination.Prev>
        {numeros.map((numero) => (
          <Pagination.Item
            key={numero}
            active={numero === pagina}
            onClick={() => aoMudar(numero)}
            aria-label={`Página ${numero}`}
          >
            {numero}
          </Pagination.Item>
        ))}
        <Pagination.Next
          disabled={pagina >= totalPaginas}
          onClick={() => aoMudar(pagina + 1)}
        >
          Próxima
        </Pagination.Next>
      </Pagination>
    </nav>
  )
}

import Button from 'react-bootstrap/Button'
import { Link } from 'react-router'

/** Ações de uma linha/cartão: Editar, Inativar (ou Reativar) e Excluir. */
export default function ClienteAcoes({
  cliente,
  aoInativar,
  aoReativar,
  aoExcluir,
  desabilitado,
}) {
  return (
    <div className="d-flex flex-wrap gap-2">
      <Button
        as={Link}
        to={`/clientes/${cliente.id}`}
        size="sm"
        variant="outline-dark"
        aria-label={`Editar ${cliente.nome}`}
      >
        Editar
      </Button>
      {cliente.ativo ? (
        <Button
          size="sm"
          variant="outline-dark"
          onClick={() => aoInativar(cliente)}
          disabled={desabilitado}
          aria-label={`Inativar ${cliente.nome}`}
        >
          Inativar
        </Button>
      ) : (
        <Button
          size="sm"
          variant="outline-dark"
          onClick={() => aoReativar(cliente)}
          disabled={desabilitado}
          aria-label={`Reativar ${cliente.nome}`}
        >
          Reativar
        </Button>
      )}
      <Button
        size="sm"
        variant="outline-danger"
        onClick={() => aoExcluir(cliente)}
        disabled={desabilitado}
        aria-label={`Excluir ${cliente.nome}`}
      >
        Excluir
      </Button>
    </div>
  )
}

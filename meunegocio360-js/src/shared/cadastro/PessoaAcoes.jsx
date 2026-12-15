import Button from 'react-bootstrap/Button'
import { Link } from 'react-router'

/**
 * Ações de uma linha/cartão: Editar, Inativar (ou Reativar) e Excluir. Com `aoEditar` o primeiro
 * botão chama a função (ex.: renomear categoria em modal, `rotuloEditar="Renomear"`); sem ele é um
 * link para `<rota>/<id>`.
 */
export default function PessoaAcoes({
  config,
  registro,
  aoEditar,
  rotuloEditar = 'Editar',
  aoInativar,
  aoReativar,
  aoExcluir,
  desabilitado,
}) {
  return (
    <div className="d-flex flex-wrap gap-2">
      {aoEditar ? (
        <Button
          size="sm"
          variant="outline-dark"
          onClick={() => aoEditar(registro)}
          disabled={desabilitado}
          aria-label={`${rotuloEditar} ${registro.nome}`}
        >
          {rotuloEditar}
        </Button>
      ) : (
        <Button
          as={Link}
          to={`${config.rota}/${registro.id}`}
          size="sm"
          variant="outline-dark"
          aria-label={`${rotuloEditar} ${registro.nome}`}
        >
          {rotuloEditar}
        </Button>
      )}
      {registro.ativo ? (
        <Button
          size="sm"
          variant="outline-dark"
          onClick={() => aoInativar(registro)}
          disabled={desabilitado}
          aria-label={`Inativar ${registro.nome}`}
        >
          Inativar
        </Button>
      ) : (
        <Button
          size="sm"
          variant="outline-dark"
          onClick={() => aoReativar(registro)}
          disabled={desabilitado}
          aria-label={`Reativar ${registro.nome}`}
        >
          Reativar
        </Button>
      )}
      <Button
        size="sm"
        variant="outline-danger"
        onClick={() => aoExcluir(registro)}
        disabled={desabilitado}
        aria-label={`Excluir ${registro.nome}`}
      >
        Excluir
      </Button>
    </div>
  )
}

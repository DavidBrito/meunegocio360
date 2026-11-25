import Card from 'react-bootstrap/Card'
import Table from 'react-bootstrap/Table'
import {
  formatarDocumento,
  mascaraTelefone,
} from '../../../shared/lib/documentos.js'
import StatusBadge from '../../../shared/ui/StatusBadge.jsx'
import ClienteAcoes from './ClienteAcoes.jsx'

const VAZIO = <span className="text-body-secondary">—</span>

/**
 * Lista de clientes: tabela no desktop e cartões no celular (sem rolagem horizontal da
 * página, RNF-061). A tabela tem legenda e cabeçalhos associados (`th scope`, RNF-060).
 */
export default function ClientesLista({ clientes, ...acoes }) {
  return (
    <>
      <div className="d-none d-md-block">
        <Table hover className="align-middle">
          <caption className="visually-hidden">Lista de clientes</caption>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col">Documento</th>
              <th scope="col">Telefone</th>
              <th scope="col">E-mail</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            {clientes.map((cliente) => (
              <tr key={cliente.id}>
                <th scope="row" className="fw-semibold">
                  {cliente.nome}
                </th>
                <td>{formatarDocumento(cliente.documento)}</td>
                <td>
                  {cliente.telefone ? mascaraTelefone(cliente.telefone) : VAZIO}
                </td>
                <td className="text-break">{cliente.email || VAZIO}</td>
                <td>
                  <StatusBadge ativo={cliente.ativo} />
                </td>
                <td>
                  <ClienteAcoes cliente={cliente} {...acoes} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      <ul className="list-unstyled d-md-none d-grid gap-3 mb-0">
        {clientes.map((cliente) => (
          <li key={cliente.id}>
            <Card>
              <Card.Body>
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <h3 className="h6 mb-1 text-break">{cliente.nome}</h3>
                  <StatusBadge ativo={cliente.ativo} />
                </div>
                <dl className="mb-3 small">
                  <dt className="visually-hidden">Documento</dt>
                  <dd className="mb-1">
                    {formatarDocumento(cliente.documento)}
                  </dd>
                  {cliente.telefone && (
                    <>
                      <dt className="d-inline fw-normal text-body-secondary">
                        Telefone:{' '}
                      </dt>
                      <dd className="d-inline">
                        {mascaraTelefone(cliente.telefone)}
                      </dd>
                      <br />
                    </>
                  )}
                  {cliente.email && (
                    <>
                      <dt className="d-inline fw-normal text-body-secondary">
                        E-mail:{' '}
                      </dt>
                      <dd className="d-inline text-break">{cliente.email}</dd>
                    </>
                  )}
                </dl>
                <ClienteAcoes cliente={cliente} {...acoes} />
              </Card.Body>
            </Card>
          </li>
        ))}
      </ul>
    </>
  )
}

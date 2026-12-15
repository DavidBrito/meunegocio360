import Button from 'react-bootstrap/Button'
import Card from 'react-bootstrap/Card'
import Table from 'react-bootstrap/Table'
import { Link } from 'react-router'
import { formatarBRL } from '../../../shared/lib/moeda.js'
import { formatarData } from '../datas.js'
import { STATUS_VENDA } from '../mensagens.js'
import VendaStatusBadge from './VendaStatusBadge.jsx'

const nomeDoCliente = (venda) => venda.cliente?.nome ?? '—'
const numeroDe = (venda) => venda.numero ?? '—'
const cancelada = (venda) => venda.status === STATUS_VENDA.CANCELADA
// Cancelada: valor riscado, mas o selo com o texto "Cancelada" continua (RNF-060).
const classeTotal = (venda) =>
  cancelada(venda) ? 'text-decoration-line-through' : ''

/**
 * Lista de vendas: tabela no desktop e cartões no celular (sem rolagem horizontal da página,
 * RNF-061). A tabela tem legenda e cabeçalhos associados (`th scope`, RNF-060).
 */
export default function VendasLista({ vendas }) {
  return (
    <>
      <div className="d-none d-md-block">
        <Table hover className="align-middle">
          <caption className="visually-hidden">Lista de vendas</caption>
          <thead>
            <tr>
              <th scope="col">Nº</th>
              <th scope="col">Data</th>
              <th scope="col">Cliente</th>
              <th scope="col" className="text-end">
                Total
              </th>
              <th scope="col">Situação</th>
              <th scope="col">Ação</th>
            </tr>
          </thead>
          <tbody>
            {vendas.map((venda) => (
              <tr key={venda.id}>
                <th scope="row">{numeroDe(venda)}</th>
                <td>{formatarData(venda.dataVenda)}</td>
                <td className="text-break">{nomeDoCliente(venda)}</td>
                <td className={`text-end text-nowrap ${classeTotal(venda)}`}>
                  {formatarBRL(venda.total)}
                </td>
                <td>
                  <VendaStatusBadge status={venda.status} />
                </td>
                <td>
                  <Button
                    as={Link}
                    to={`/vendas/${venda.id}`}
                    variant="outline-dark"
                    aria-label={`Abrir venda ${venda.numero ? `nº ${venda.numero}` : 'em rascunho'} de ${nomeDoCliente(venda)}`}
                  >
                    Abrir
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      <ul className="list-unstyled d-md-none d-grid gap-3 mb-0">
        {vendas.map((venda) => (
          <li key={venda.id}>
            <Card>
              <Card.Body>
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <h2 className="h6 mb-1 text-break">{nomeDoCliente(venda)}</h2>
                  <VendaStatusBadge status={venda.status} />
                </div>
                <dl className="mb-3 small">
                  <div className="d-flex gap-1">
                    <dt className="fw-normal text-body-secondary">Nº:</dt>
                    <dd className="mb-0">{numeroDe(venda)}</dd>
                  </div>
                  <div className="d-flex gap-1">
                    <dt className="fw-normal text-body-secondary">Data:</dt>
                    <dd className="mb-0">{formatarData(venda.dataVenda)}</dd>
                  </div>
                  <div className="d-flex gap-1">
                    <dt className="fw-normal text-body-secondary">Total:</dt>
                    <dd className={`mb-0 ${classeTotal(venda)}`}>
                      {formatarBRL(venda.total)}
                    </dd>
                  </div>
                </dl>
                <Button
                  as={Link}
                  to={`/vendas/${venda.id}`}
                  variant="outline-dark"
                >
                  Abrir
                </Button>
              </Card.Body>
            </Card>
          </li>
        ))}
      </ul>
    </>
  )
}

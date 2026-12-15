import Card from 'react-bootstrap/Card'
import Table from 'react-bootstrap/Table'
import { formatarDocumento, mascaraTelefone } from '../lib/documentos.js'
import StatusBadge from '../ui/StatusBadge.jsx'
import PessoaAcoes from './PessoaAcoes.jsx'

const VAZIO = <span className="text-body-secondary">—</span>

/**
 * Lista de clientes ou fornecedores: tabela no desktop e cartões no celular (sem rolagem horizontal da
 * página, RNF-061). A tabela tem legenda e cabeçalhos associados (`th scope`, RNF-060).
 */
export default function PessoasLista({ config, registros, ...acoes }) {
  return (
    <>
      <div className="d-none d-md-block">
        <Table hover className="align-middle">
          <caption className="visually-hidden">
            Lista de {config.plural}
          </caption>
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
            {registros.map((registro) => (
              <tr key={registro.id}>
                <th scope="row" className="fw-semibold">
                  {registro.nome}
                </th>
                <td>{formatarDocumento(registro.documento)}</td>
                <td>
                  {registro.telefone
                    ? mascaraTelefone(registro.telefone)
                    : VAZIO}
                </td>
                <td className="text-break">{registro.email || VAZIO}</td>
                <td>
                  <StatusBadge ativo={registro.ativo} />
                </td>
                <td>
                  <PessoaAcoes config={config} registro={registro} {...acoes} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      <ul className="list-unstyled d-md-none d-grid gap-3 mb-0">
        {registros.map((registro) => (
          <li key={registro.id}>
            <Card>
              <Card.Body>
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <h3 className="h6 mb-1 text-break">{registro.nome}</h3>
                  <StatusBadge ativo={registro.ativo} />
                </div>
                <dl className="mb-3 small">
                  <dt className="visually-hidden">Documento</dt>
                  <dd className="mb-1">
                    {formatarDocumento(registro.documento)}
                  </dd>
                  {registro.telefone && (
                    <>
                      <dt className="d-inline fw-normal text-body-secondary">
                        Telefone:{' '}
                      </dt>
                      <dd className="d-inline">
                        {mascaraTelefone(registro.telefone)}
                      </dd>
                      <br />
                    </>
                  )}
                  {registro.email && (
                    <>
                      <dt className="d-inline fw-normal text-body-secondary">
                        E-mail:{' '}
                      </dt>
                      <dd className="d-inline text-break">{registro.email}</dd>
                    </>
                  )}
                </dl>
                <PessoaAcoes config={config} registro={registro} {...acoes} />
              </Card.Body>
            </Card>
          </li>
        ))}
      </ul>
    </>
  )
}

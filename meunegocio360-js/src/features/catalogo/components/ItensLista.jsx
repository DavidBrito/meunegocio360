import Badge from 'react-bootstrap/Badge'
import Card from 'react-bootstrap/Card'
import Table from 'react-bootstrap/Table'
import { formatarBRL } from '../../../shared/lib/moeda.js'
import PessoaAcoes from '../../../shared/cadastro/PessoaAcoes.jsx'
import StatusBadge from '../../../shared/ui/StatusBadge.jsx'
import { ITEM } from '../config.js'
import { ROTULOS_TIPO, TIPOS_ITEM } from '../tipos.js'

const VAZIO = <span className="text-body-secondary">—</span>

/** Selo do tipo: texto + cor (a informação nunca é só cor, RNF-060). */
function TipoBadge({ tipo }) {
  return tipo === TIPOS_ITEM.PRODUTO ? (
    <Badge bg="dark">{ROTULOS_TIPO[tipo]}</Badge>
  ) : (
    <Badge bg="light" text="dark" className="border">
      {ROTULOS_TIPO[tipo]}
    </Badge>
  )
}

/**
 * Lista do catálogo: tabela no desktop e cartões no celular (sem rolagem horizontal da página,
 * RNF-061). A tabela tem legenda e cabeçalhos associados (`th scope`, RNF-060).
 */
export default function ItensLista({ itens, ...acoes }) {
  return (
    <>
      <div className="d-none d-md-block">
        <Table hover className="align-middle">
          <caption className="visually-hidden">Lista do catálogo</caption>
          <thead>
            <tr>
              <th scope="col">Código</th>
              <th scope="col">Nome</th>
              <th scope="col">Tipo</th>
              <th scope="col">Categoria</th>
              <th scope="col">Unidade</th>
              <th scope="col" className="text-end">
                Preço
              </th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            {itens.map((item) => (
              <tr key={item.id}>
                <td>{item.codigo || VAZIO}</td>
                <th scope="row" className="fw-semibold">
                  {item.nome}
                </th>
                <td>
                  <TipoBadge tipo={item.tipo} />
                </td>
                <td>{item.categoria?.nome ?? VAZIO}</td>
                <td>{item.unidade}</td>
                <td className="text-end text-nowrap">
                  {formatarBRL(item.preco)}
                </td>
                <td>
                  <StatusBadge ativo={item.ativo} />
                </td>
                <td>
                  <PessoaAcoes config={ITEM} registro={item} {...acoes} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      <ul className="list-unstyled d-md-none d-grid gap-3 mb-0">
        {itens.map((item) => (
          <li key={item.id}>
            <Card>
              <Card.Body>
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <h3 className="h6 mb-1 text-break">{item.nome}</h3>
                  <StatusBadge ativo={item.ativo} />
                </div>
                <div className="mb-2">
                  <TipoBadge tipo={item.tipo} />
                </div>
                <dl className="mb-3 small">
                  <dt className="d-inline fw-normal text-body-secondary">
                    Preço:{' '}
                  </dt>
                  <dd className="d-inline">{formatarBRL(item.preco)}</dd>
                  <span className="text-body-secondary"> / </span>
                  <dd className="d-inline">{item.unidade}</dd>
                  <br />
                  {item.codigo && (
                    <>
                      <dt className="d-inline fw-normal text-body-secondary">
                        Código:{' '}
                      </dt>
                      <dd className="d-inline text-break">{item.codigo}</dd>
                      <br />
                    </>
                  )}
                  {item.categoria && (
                    <>
                      <dt className="d-inline fw-normal text-body-secondary">
                        Categoria:{' '}
                      </dt>
                      <dd className="d-inline text-break">
                        {item.categoria.nome}
                      </dd>
                    </>
                  )}
                </dl>
                <PessoaAcoes config={ITEM} registro={item} {...acoes} />
              </Card.Body>
            </Card>
          </li>
        ))}
      </ul>
    </>
  )
}

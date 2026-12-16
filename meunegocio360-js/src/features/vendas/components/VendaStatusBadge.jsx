import Badge from 'react-bootstrap/Badge'
import { ROTULOS_STATUS, STATUS_VENDA } from '../mensagens.js'

const VARIANTES = {
  [STATUS_VENDA.RASCUNHO]: 'secondary',
  [STATUS_VENDA.CONFIRMADA]: 'success',
  [STATUS_VENDA.CANCELADA]: 'danger',
}

/** Situação da venda: texto + cor (a informação nunca é só cor, RNF-060). */
export default function VendaStatusBadge({ status }) {
  return (
    <Badge bg={VARIANTES[status] ?? 'secondary'}>
      {ROTULOS_STATUS[status] ?? status}
    </Badge>
  )
}

import Badge from 'react-bootstrap/Badge'

/** Situação do registro: texto + cor (a informação nunca é só cor, RNF-FE 2.2). */
export default function StatusBadge({ ativo }) {
  return (
    <Badge bg={ativo ? 'success' : 'secondary'}>
      {ativo ? 'Ativo' : 'Inativo'}
    </Badge>
  )
}

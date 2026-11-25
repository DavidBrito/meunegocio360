import { useState } from 'react'
import Card from 'react-bootstrap/Card'
import ClienteSelect from '../components/ClienteSelect.jsx'

/** Rota de apoio (`/dev/cliente-select`), registrada SOMENTE em desenvolvimento (RF-FE-003). */
export default function ClienteSelectDevPage() {
  const [escolhido, setEscolhido] = useState(null)
  return (
    <>
      <title>Seletor de cliente (dev) — MeuNegócio360</title>
      <h1 className="h2">Seletor de cliente (apoio de desenvolvimento)</h1>
      <Card className="mb-3">
        <Card.Body>
          <ClienteSelect value={escolhido} onChange={setEscolhido} />
        </Card.Body>
      </Card>
      <p>
        Selecionado:{' '}
        <code data-testid="selecionado">{JSON.stringify(escolhido)}</code>
      </p>
    </>
  )
}

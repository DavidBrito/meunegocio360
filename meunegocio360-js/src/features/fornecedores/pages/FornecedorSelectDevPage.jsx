import { useState } from 'react'
import Card from 'react-bootstrap/Card'
import FornecedorSelect from '../components/FornecedorSelect.jsx'

/** Rota de apoio (`/dev/fornecedor-select`), registrada SOMENTE em desenvolvimento (RF-FE-004). */
export default function FornecedorSelectDevPage() {
  const [escolhido, setEscolhido] = useState(null)
  return (
    <>
      <title>Seletor de fornecedor (dev) — MeuNegócio360</title>
      <h1 className="h2">Seletor de fornecedor (apoio de desenvolvimento)</h1>
      <Card className="mb-3">
        <Card.Body>
          <FornecedorSelect value={escolhido} onChange={setEscolhido} />
        </Card.Body>
      </Card>
      <p>
        Selecionado: <code>{JSON.stringify(escolhido)}</code>
      </p>
    </>
  )
}

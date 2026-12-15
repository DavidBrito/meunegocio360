import { useState } from 'react'
import Card from 'react-bootstrap/Card'
import Form from 'react-bootstrap/Form'
import ItemCatalogoSelect from '../components/ItemCatalogoSelect.jsx'
import { TIPOS_ITEM } from '../tipos.js'

const OPCOES = [
  ['', 'Sem filtro de tipo'],
  [TIPOS_ITEM.PRODUTO, 'tipo="PRODUTO" (telas de estoque)'],
  [TIPOS_ITEM.SERVICO, 'tipo="SERVICO"'],
]

/** Rota de apoio (`/dev/item-select`), registrada SOMENTE em desenvolvimento (RF-FE-005). */
export default function ItemSelectDevPage() {
  const [tipo, setTipo] = useState('')
  const [escolhido, setEscolhido] = useState(null)
  return (
    <>
      <title>Seletor de item (dev) — MeuNegócio360</title>
      <h1 className="h2">Seletor de item (apoio de desenvolvimento)</h1>
      <Card className="mb-3">
        <Card.Body>
          <fieldset className="mb-3">
            <legend className="fs-6">Propriedade `tipo` do seletor</legend>
            {OPCOES.map(([valor, rotulo]) => (
              <Form.Check
                key={valor || 'todos'}
                type="radio"
                id={`dev-tipo-${valor || 'todos'}`}
                name="dev-tipo"
                label={rotulo}
                checked={tipo === valor}
                onChange={() => {
                  setTipo(valor)
                  setEscolhido(null)
                }}
              />
            ))}
          </fieldset>
          <ItemCatalogoSelect
            key={tipo}
            tipo={tipo}
            value={escolhido}
            onChange={setEscolhido}
          />
        </Card.Body>
      </Card>
      <p>
        Selecionado: <code>{JSON.stringify(escolhido)}</code>
      </p>
    </>
  )
}

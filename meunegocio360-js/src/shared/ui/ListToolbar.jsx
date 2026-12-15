import { useEffect, useState } from 'react'
import Col from 'react-bootstrap/Col'
import Form from 'react-bootstrap/Form'
import Row from 'react-bootstrap/Row'
import { useDebouncedValue } from '../lib/useDebouncedValue.js'

/**
 * Barra da listagem: busca com *debounce* de 400 ms e filtro de situação (mais `children`, filtros
 * extras da tela). Sem `aoMudarSituacao`, o filtro de situação não aparece (vendas filtram por status). O valor da busca na
 * URL é a fonte da verdade: ao mudar de fora (ex.: "Limpar filtros"), o campo acompanha.
 */
export default function ListToolbar({
  q,
  situacao,
  aoBuscar,
  aoMudarSituacao,
  rotuloBusca = 'Buscar por nome ou documento',
  maxLengthBusca = 160, // limite de `q` na API: 160 em clientes e fornecedores, 150 em itens, 80 em categorias
  children = null,
}) {
  const [texto, setTexto] = useState(q)
  const atrasado = useDebouncedValue(texto, 400)

  // URL -> campo (ex.: "Limpar filtros", botão voltar): ajuste de estado durante a renderização,
  // sem efeito. Só sobrescreve se a URL difere do que a pessoa digitou (evita comer espaços).
  const [qAnterior, setQAnterior] = useState(q)
  if (q !== qAnterior) {
    setQAnterior(q)
    if (q !== texto.trim()) setTexto(q)
  }

  // Campo -> URL, só depois do debounce e se mudou.
  useEffect(() => {
    if (atrasado.trim() !== q) aoBuscar(atrasado.trim())
  }, [atrasado]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Form role="search" onSubmit={(e) => e.preventDefault()} className="mb-3">
      <Row className="g-2 align-items-end">
        <Col xs={12} md={children || !aoMudarSituacao ? 12 : 8}>
          <Form.Label htmlFor="lista-busca">{rotuloBusca}</Form.Label>
          <Form.Control
            id="lista-busca"
            type="search"
            autoComplete="off"
            maxLength={maxLengthBusca}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </Col>
        {
          children /* filtros extras da tela (cada um em uma <Col md={4}>), antes da situação */
        }
        {aoMudarSituacao && (
          <Col xs={12} md={4}>
            <Form.Label htmlFor="lista-situacao">Situação</Form.Label>
            <Form.Select
              id="lista-situacao"
              value={situacao}
              onChange={(e) => aoMudarSituacao(e.target.value)}
            >
              <option value="ATIVO">Ativos</option>
              <option value="INATIVO">Inativos</option>
              <option value="TODOS">Todos</option>
            </Form.Select>
          </Col>
        )}
      </Row>
    </Form>
  )
}

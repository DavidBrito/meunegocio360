import { useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import Col from 'react-bootstrap/Col'
import Form from 'react-bootstrap/Form'
import { Link, useLocation } from 'react-router'
import ListaConteudo from '../../../shared/cadastro/ListaConteudo.jsx'
import { useUrlFilters } from '../../../shared/lib/useUrlFilters.js'
import ListToolbar from '../../../shared/ui/ListToolbar.jsx'
import { AcessoNegadoPage } from '../../auth'
import { ClienteSelect, useCliente } from '../../clientes'
import VendasLista from '../components/VendasLista.jsx'
import { useConsumirMensagem, useVendas } from '../hooks.js'
import { ROTULOS_STATUS } from '../mensagens.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATA = /^\d{4}-\d{2}-\d{2}$/
const STATUS_FILTRO = ['TODAS', ...Object.keys(ROTULOS_STATUS)]
// Filtros próprios de vendas, na URL (RNF-FE-27): `?status=&clienteId=&de=&ate=`. Valor inválido é ignorado.
const EXTRAS = {
  status: { padrao: 'TODAS', validar: (v) => STATUS_FILTRO.includes(v) },
  clienteId: { padrao: '', validar: (v) => UUID.test(v) },
  de: { padrao: '', validar: (v) => DATA.test(v) },
  ate: { padrao: '', validar: (v) => DATA.test(v) },
}

/**
 * `/vendas` (RF-FE-007): busca por número ou cliente, filtros de status, cliente e período, e
 * paginação, todos na URL e aplicados no servidor.
 */
export default function VendasPage() {
  const location = useLocation()
  const [mensagem] = useState(location.state?.mensagem) // lida uma vez; o estado é limpo abaixo
  useConsumirMensagem(mensagem)
  const { filtros, atualizar, limpar } = useUrlFilters({ extras: EXTRAS })
  const consulta = useVendas({
    q: filtros.q,
    status: filtros.status,
    clienteId: filtros.clienteId,
    de: filtros.de,
    ate: filtros.ate,
    pagina: filtros.pagina,
  })
  const cliente = useCliente(filtros.clienteId)
  const clienteFiltro = cliente.data
    ? {
        id: cliente.data.id,
        nome: cliente.data.nome,
        documento: cliente.data.documento,
      }
    : null

  if (consulta.error?.code === 'ACCESS_DENIED') return <AcessoNegadoPage />

  const comFiltro =
    filtros.q !== '' ||
    filtros.status !== 'TODAS' ||
    filtros.clienteId !== '' ||
    filtros.de !== '' ||
    filtros.ate !== ''

  return (
    <>
      <title>Vendas — MeuNegócio360</title>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h2 mb-0">Vendas</h1>
        <Button as={Link} to="/vendas/nova" variant="primary">
          Nova venda
        </Button>
      </div>

      {mensagem && (
        <Alert variant="success" role="status">
          {mensagem}
        </Alert>
      )}

      <ListToolbar
        q={filtros.q}
        aoBuscar={(q) => atualizar({ q }, { substituir: true })}
        rotuloBusca="Buscar por número ou cliente"
        maxLengthBusca={160}
      >
        <Col xs={12} md={4}>
          <Form.Label htmlFor="vendas-status">Status</Form.Label>
          <Form.Select
            id="vendas-status"
            value={filtros.status}
            onChange={(e) => atualizar({ status: e.target.value })}
          >
            <option value="TODAS">Todas</option>
            {Object.entries(ROTULOS_STATUS).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>
                {rotulo}
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col xs={12} md={8}>
          <div className="d-flex gap-2 align-items-end">
            <div className="flex-grow-1">
              <ClienteSelect
                id="vendas-cliente"
                label="Cliente"
                value={clienteFiltro}
                onChange={(valor) => atualizar({ clienteId: valor?.id ?? '' })}
              />
            </div>
            {filtros.clienteId && (
              <Button
                variant="outline-dark"
                className="mb-4"
                onClick={() => atualizar({ clienteId: '' })}
              >
                Limpar
                <span className="visually-hidden"> filtro de cliente</span>
              </Button>
            )}
          </div>
        </Col>
        <Col xs={6} md={4}>
          <Form.Label htmlFor="vendas-de">De</Form.Label>
          <Form.Control
            id="vendas-de"
            type="date"
            value={filtros.de}
            max={filtros.ate || undefined}
            onChange={(e) => atualizar({ de: e.target.value })}
          />
        </Col>
        <Col xs={6} md={4}>
          <Form.Label htmlFor="vendas-ate">Até</Form.Label>
          <Form.Control
            id="vendas-ate"
            type="date"
            value={filtros.ate}
            min={filtros.de || undefined}
            onChange={(e) => atualizar({ ate: e.target.value })}
          />
        </Col>
      </ListToolbar>

      <ListaConteudo
        consulta={consulta}
        pagina={filtros.pagina}
        aoMudarPagina={(pagina) => atualizar({ pagina })}
        aoIrParaPrimeira={() => atualizar({ pagina: 1 }, { substituir: true })}
        comFiltro={comFiltro}
        aoLimpar={limpar}
        textos={{
          erro: 'Não foi possível carregar as vendas.',
          vazioComFiltro: 'Nenhuma venda encontrada para os filtros aplicados.',
          vazioSemFiltro:
            'Nenhuma venda registrada. Registre a primeira venda.',
        }}
        acaoVazia={
          <Button as={Link} to="/vendas/nova" variant="primary">
            Nova venda
          </Button>
        }
      >
        {(lista) => <VendasLista vendas={lista} />}
      </ListaConteudo>
    </>
  )
}

import { useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Badge from 'react-bootstrap/Badge'
import Button from 'react-bootstrap/Button'
import Card from 'react-bootstrap/Card'
import Table from 'react-bootstrap/Table'
import { Link } from 'react-router'
import { formatarDocumento } from '../../../shared/lib/documentos.js'
import { formatarBRL, quantidadeDaApi } from '../../../shared/lib/moeda.js'
import { PERFIS } from '../../../shared/lib/perfis.js'
import { useAuth } from '../../auth'
import { useEmpresa } from '../../empresa'
import { formatarData, formatarDataHora, formatarDiaNoFuso } from '../datas.js'
import { useCancelarVenda, useConsumirMensagem } from '../hooks.js'
import {
  MSG_CONFLITO,
  MSG_CONTA_PAGA,
  MSG_MUDOU_DE_SITUACAO,
  MSG_EMPRESA,
  mensagemDeFalha,
  MENSAGENS_ALERTA,
  STATUS_VENDA,
} from '../mensagens.js'
import CancelarVendaModal from './CancelarVendaModal.jsx'
import VendaStatusBadge from './VendaStatusBadge.jsx'

const ROTULO_TIPO = { PRODUTO: 'Produto', SERVICO: 'Serviço' }
const nomeDe = (registro) => registro.usuario ?? 'usuário removido'
const VAZIO = <span className="text-body-secondary">—</span>

function textoDoHistorico(registro, fuso) {
  const quando = formatarDataHora(registro.ocorridoEm, fuso)
  if (registro.acao === 'VENDA_CONFIRMADA')
    return `Confirmada por ${nomeDe(registro)} em ${quando}`
  if (registro.acao === 'VENDA_CANCELADA')
    return `Cancelada por ${nomeDe(registro)} em ${quando}${registro.detalhe ? `: ${registro.detalhe}` : ''}`
  return `${nomeDe(registro)} em ${quando}`
}

/**
 * Venda confirmada ou cancelada, em modo leitura (RF-FE-007): dados, itens e total devolvidos pelo
 * servidor, contas a receber geradas (link só para o `ADMIN`), histórico no fuso da empresa e, se
 * confirmada, o cancelamento com motivo.
 */
export default function VendaDetalhe({
  venda,
  mensagemInicial = '',
  aoRecarregar,
  aoNegar,
}) {
  const { usuario } = useAuth()
  const { empresa } = useEmpresa()
  const fuso = empresa.fusoHorario
  const cancelar = useCancelarVenda()
  const [aviso, setAviso] = useState(mensagemInicial)
  useConsumirMensagem(mensagemInicial)
  const [modalAberto, setModalAberto] = useState(false)
  const [erro, setErro] = useState(null) // { texto, recarregar }

  const ehAdmin = usuario.perfil === PERFIS.ADMIN
  const cancelada = venda.status === STATUS_VENDA.CANCELADA
  const podeCancelar = venda.status === STATUS_VENDA.CONFIRMADA

  async function cancelarVenda(motivo) {
    setErro(null)
    try {
      await cancelar.mutateAsync({ id: venda.id, versao: venda.versao, motivo })
      setModalAberto(false)
      setAviso('Venda cancelada.')
    } catch (falha) {
      if (falha.code === 'ACCESS_DENIED') return aoNegar()
      if (falha.code === 'SALE_HAS_PAID_RECEIVABLES')
        return setErro({ texto: MSG_CONTA_PAGA })
      if (falha.code === 'VERSION_CONFLICT')
        return setErro({ texto: MSG_CONFLITO, recarregar: true })
      if (falha.code === 'SALE_INVALID_STATUS')
        return setErro({ texto: MSG_MUDOU_DE_SITUACAO, recarregar: true })
      if (falha.code === 'COMPANY_NOT_ACTIVE')
        return setErro({ texto: MSG_EMPRESA })
      if (MENSAGENS_ALERTA[falha.code])
        return setErro({ texto: MENSAGENS_ALERTA[falha.code] })
      setErro({ texto: mensagemDeFalha(falha) })
    }
  }

  async function recarregar() {
    await aoRecarregar()
    setModalAberto(false)
    setErro(null)
  }

  return (
    <>
      <title>Venda nº {venda.numero} — MeuNegócio360</title>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h2 mb-0">
          Venda nº {venda.numero} <VendaStatusBadge status={venda.status} />
        </h1>
        <div className="d-flex gap-2">
          <Button as={Link} to="/vendas" variant="outline-dark">
            Voltar para a lista
          </Button>
          {podeCancelar && (
            <Button
              variant="danger"
              onClick={() => {
                setErro(null)
                setModalAberto(true)
              }}
            >
              Cancelar venda
            </Button>
          )}
        </div>
      </div>

      {aviso && (
        <Alert variant="success" role="status">
          {aviso}
        </Alert>
      )}
      {cancelada && (
        <Alert variant="warning" role="status">
          Venda cancelada em {formatarDiaNoFuso(venda.canceladaEm, fuso)} por{' '}
          {venda.canceladaPor?.nome}. Motivo: {venda.motivoCancelamento}.
        </Alert>
      )}

      <Card className="mb-4">
        <Card.Body>
          <dl className="row mb-0">
            <dt className="col-sm-3">Cliente</dt>
            <dd className="col-sm-9">
              {venda.cliente?.nome ?? '—'}
              <div className="small text-body-secondary">
                {venda.cliente
                  ? formatarDocumento(venda.cliente.documento)
                  : ''}
              </div>
            </dd>
            <dt className="col-sm-3">Data da venda</dt>
            <dd className="col-sm-9">{formatarData(venda.dataVenda)}</dd>
            <dt className="col-sm-3">Observação</dt>
            <dd className="col-sm-9 mb-0 text-break">
              {venda.observacao || VAZIO}
            </dd>
          </dl>
        </Card.Body>
      </Card>

      <h2 className="h4">Itens</h2>
      <div className="table-responsive mb-2">
        <Table className="align-middle">
          <caption className="visually-hidden">Itens da venda</caption>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col" className="text-end">
                Quantidade
              </th>
              <th scope="col" className="text-end">
                Preço unitário
              </th>
              <th scope="col" className="text-end">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {venda.itens.map((item) => (
              <tr key={item.id}>
                <th scope="row" className="fw-normal">
                  <div className="fw-semibold">{item.nome}</div>
                  <div className="small text-body-secondary">
                    {item.codigo ? `${item.codigo} · ` : ''}
                    <Badge bg="light" text="dark" className="border">
                      {ROTULO_TIPO[item.tipo] ?? item.tipo}
                    </Badge>
                  </div>
                </th>
                <td className="text-end text-nowrap">
                  {quantidadeDaApi(item.quantidade)}
                  {item.unidade ? ` ${item.unidade}` : ''}
                </td>
                <td className="text-end text-nowrap">
                  {formatarBRL(item.precoUnitario)}
                </td>
                <td className="text-end text-nowrap">
                  {formatarBRL(item.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
      <p className="text-end fs-5 fw-semibold mb-4">
        Total da venda: {formatarBRL(venda.total)}
      </p>

      <h2 className="h4">Contas a receber geradas</h2>
      {venda.contasReceber.length === 0 ? (
        <p className="text-body-secondary mb-4">
          Nenhuma conta a receber gerada.
        </p>
      ) : (
        <ul className="list-group mb-4">
          {venda.contasReceber.map((conta) => (
            <li
              key={conta.id}
              className="list-group-item d-flex flex-wrap justify-content-between gap-2"
            >
              <span>
                Parcela {conta.parcela}/{conta.totalParcelas} · vence em{' '}
                {formatarData(conta.vencimento)}
              </span>
              <span className="d-flex gap-3">
                <strong>{formatarBRL(conta.valor)}</strong>
                {ehAdmin && (
                  <Link to={`/contas-receber/${conta.id}`}>
                    Abrir parcela {conta.parcela}
                  </Link>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      <h2 className="h4">Histórico</h2>
      {venda.historico.length === 0 ? (
        <p className="text-body-secondary">Nenhum registro no histórico.</p>
      ) : (
        <ol className="list-unstyled">
          {venda.historico.map((registro) => (
            <li key={`${registro.acao}-${registro.ocorridoEm}`}>
              {textoDoHistorico(registro, fuso)}
            </li>
          ))}
        </ol>
      )}

      {modalAberto && (
        <CancelarVendaModal
          aberto
          carregando={cancelar.isPending}
          erro={erro?.texto}
          acaoErro={
            erro?.recarregar
              ? { rotulo: 'Recarregar dados', aoClicar: recarregar }
              : null
          }
          aoConfirmar={cancelarVenda}
          aoVoltar={() => setModalAberto(false)}
        />
      )}
    </>
  )
}

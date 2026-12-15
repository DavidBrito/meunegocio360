import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import Form from 'react-bootstrap/Form'
import Spinner from 'react-bootstrap/Spinner'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link, useBlocker, useNavigate } from 'react-router'
import ConfirmModal from '../../../shared/ui/ConfirmModal.jsx'
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx'
import { ClienteSelect } from '../../clientes'
import { useEmpresa } from '../../empresa'
import { hojeNoFuso } from '../datas.js'
import {
  useConfirmarVenda,
  useConsumirMensagem,
  useExcluirVenda,
  useSalvarVenda,
} from '../hooks.js'
import { vendasApi } from '../api/vendasApi.js'
import {
  MENSAGENS_ALERTA,
  MSG_CLIENTE_INVALIDO,
  MSG_CONFLITO,
  MSG_EMPRESA,
  MSG_GENERICA,
  MSG_ITEM_INVALIDO,
  MSG_MUDOU_DE_SITUACAO,
  MSG_PARCELA_PEQUENA,
  mensagemDeFalha,
  MSG_SEM_ITENS,
  STATUS_VENDA,
} from '../mensagens.js'
import {
  deVenda,
  MAX_OBSERVACAO,
  paraPayload,
  valoresIniciais,
  vendaSchema,
} from '../schemas.js'
import ConfirmarVendaModal from './ConfirmarVendaModal.jsx'
import ItensVendaTabela from './ItensVendaTabela.jsx'

const CODIGOS_QUE_FECHAM_O_MODAL = new Set([
  'CUSTOMER_INVALID',
  'ITEM_INVALID',
  'SALE_INVALID_STATUS',
  'VERSION_CONFLICT',
  'COMPANY_NOT_ACTIVE',
  ...Object.keys(MENSAGENS_ALERTA),
])

const focar = (id) => document.getElementById(id)?.focus()

// Campo do servidor (`clienteId`, `itens.0.precoUnitario`) -> campo do formulário; `null` se não existe.
function campoDoFormulario(campo) {
  if (campo === 'clienteId') return 'cliente'
  if (campo === 'dataVenda' || campo === 'observacao') return campo
  const linha =
    /^itens\.(\d+)\.(quantidade|precoUnitario|itemCatalogoId)$/.exec(campo)
  if (!linha) return null
  return `itens.${linha[1]}.${linha[2] === 'precoUnitario' ? 'preco' : linha[2]}`
}

function idDoCampo(campo) {
  if (campo === 'cliente') return 'venda-cliente'
  if (campo === 'dataVenda' || campo === 'observacao') return `venda-${campo}`
  const [, indice, nome] = campo.split('.')
  return `venda-item-${indice}-${nome === 'itemCatalogoId' ? 'quantidade' : nome}`
}

/**
 * Formulário do rascunho de venda (RF-FE-007), em `/vendas/nova` e `/vendas/:id`. Salva o rascunho,
 * confirma (salva e abre o modal de parcelas) e exclui o rascunho. Decide por `code` (RNF-FE-14) e
 * nunca perde o que foi digitado por causa de um erro. `venda` é o rascunho carregado (ou `null`).
 */
export default function VendaForm({
  venda = null,
  mensagemInicial = '',
  aoRecarregar,
  aoNegar,
}) {
  const navigate = useNavigate()
  const { empresa } = useEmpresa()
  const salvar = useSalvarVenda()
  const confirmar = useConfirmarVenda()
  const excluir = useExcluirVenda()
  // Rascunho já gravado (id e versão lida junto dos valores exibidos, RNF-BE-28). Na criação só
  // passa a existir depois do primeiro salvamento.
  const [registro, setRegistro] = useState(
    venda ? { id: venda.id, versao: venda.versao } : null,
  )
  const [aviso, setAviso] = useState(mensagemInicial)
  useConsumirMensagem(mensagemInicial)
  const [erro, setErro] = useState(null) // { tipo, texto }
  const [modal, setModal] = useState(null) // 'confirmar' | 'excluir' | 'descartar'
  const [erroModal, setErroModal] = useState('')
  const [origem, setOrigem] = useState('salvar') // qual botão disparou o salvamento
  const enviando = useRef(false) // impede envio duplicado antes do próximo render
  const liberado = useRef(false) // saída já decidida: não pedir confirmação de novo

  const {
    control,
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(vendaSchema),
    defaultValues: venda
      ? deVenda(venda)
      : valoresIniciais(hojeNoFuso(empresa.fusoHorario)),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })
  const observacao = useWatch({ control, name: 'observacao' })
  const dataVenda = useWatch({ control, name: 'dataVenda' })

  // Alterações não salvas: aviso ao fechar a aba (RF-FE-007) e na navegação interna (useBlocker).
  useEffect(() => {
    if (!isDirty) return undefined
    const impedirSaida = (evento) => evento.preventDefault()
    window.addEventListener('beforeunload', impedirSaida)
    return () => window.removeEventListener('beforeunload', impedirSaida)
  }, [isDirty])
  const bloqueio = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty &&
      !liberado.current &&
      currentLocation.pathname !== nextLocation.pathname,
  )
  const pedindoDescarte = modal === 'descartar' || bloqueio.state === 'blocked'

  const comRegistro = Boolean(registro)
  const ocupado = salvar.isPending || confirmar.isPending || excluir.isPending

  async function persistir(valores) {
    const payload = paraPayload(valores)
    const salva = await salvar.mutateAsync(
      registro
        ? { id: registro.id, versao: registro.versao, ...payload }
        : payload,
    )
    setRegistro({ id: salva.id, versao: salva.versao })
    reset(deVenda(salva)) // o que vale é o que o servidor devolveu, inclusive o total
    return salva
  }

  function irPara(destino, opcoes) {
    liberado.current = true
    navigate(destino, opcoes)
  }

  function tratarFalha(falha, { noModal = false } = {}) {
    const { code } = falha
    if (code === 'ACCESS_DENIED') return aoNegar()
    if (noModal && code === 'SALE_INSTALLMENT_TOO_SMALL')
      return setErroModal(MSG_PARCELA_PEQUENA)
    if (noModal && code === 'VALIDATION_ERROR')
      return setErroModal('Revise as parcelas e o primeiro vencimento.')
    // Falha sem `code` de negócio (rede, 5xx): o modal fica aberto, com as parcelas escolhidas.
    if (noModal && !CODIGOS_QUE_FECHAM_O_MODAL.has(code))
      return setErroModal(mensagemDeFalha(falha))
    setModal(null)

    if (code === 'VALIDATION_ERROR') {
      const doServidor = falha.errors
        .map((e) => ({ campo: campoDoFormulario(e.field), texto: e.message }))
        .filter((e) => e.campo)
      if (doServidor.length === 0)
        return setErro({ tipo: 'alerta', texto: MSG_GENERICA })
      doServidor.forEach((e) =>
        setError(e.campo, { type: 'server', message: e.texto }),
      )
      return focar(idDoCampo(doServidor[0].campo))
    }
    if (code === 'CUSTOMER_INVALID') {
      setError('cliente', { type: 'server', message: MSG_CLIENTE_INVALIDO })
      return focar('venda-cliente')
    }
    if (code === 'ITEM_INVALID') {
      const linhas = falha.errors
        .map((e) => campoDoFormulario(e.field))
        .filter((campo) => campo?.endsWith('.itemCatalogoId'))
      if (linhas.length === 0)
        return setErro({ tipo: 'alerta', texto: MSG_ITEM_INVALIDO })
      linhas.forEach((campo) =>
        setError(campo, { type: 'server', message: MSG_ITEM_INVALIDO }),
      )
      return focar(idDoCampo(linhas[0]))
    }
    if (code === 'SALE_INVALID_STATUS')
      return setErro({ tipo: 'recarregar', texto: MSG_MUDOU_DE_SITUACAO })
    if (code === 'VERSION_CONFLICT')
      return setErro({ tipo: 'recarregar', texto: MSG_CONFLITO })
    if (code === 'COMPANY_NOT_ACTIVE')
      return setErro({ tipo: 'empresa', texto: MSG_EMPRESA })
    if (MENSAGENS_ALERTA[code])
      return setErro({ tipo: 'alerta', texto: MENSAGENS_ALERTA[code] })
    return setErro({ tipo: 'falha', texto: mensagemDeFalha(falha) })
  }

  // Foco no primeiro campo inválido: o seletor de cliente não repassa `ref` ao RHF.
  const aoInvalido = (invalidos) => {
    if (invalidos.cliente) focar('venda-cliente')
  }

  async function protegido(acao) {
    if (enviando.current) return
    enviando.current = true
    try {
      await acao()
    } finally {
      enviando.current = false
    }
  }

  async function salvarRascunho(valores) {
    setErro(null)
    setAviso('')
    try {
      const salva = await persistir(valores)
      if (venda) return setAviso('Rascunho salvo.')
      irPara(`/vendas/${salva.id}`, {
        replace: true,
        state: { mensagem: 'Rascunho salvo.' },
      })
    } catch (falha) {
      tratarFalha(falha)
    }
  }

  async function abrirConfirmacao(valores) {
    setErro(null)
    setAviso('')
    if (valores.itens.length === 0)
      return setErro({ tipo: 'alerta', texto: MSG_SEM_ITENS })
    try {
      if (!registro || isDirty) await persistir(valores)
      setErroModal('')
      setModal('confirmar')
    } catch (falha) {
      tratarFalha(falha)
    }
  }

  // Os `handleSubmit` são criados no clique (não na renderização): a guarda usa uma ref.
  function aoSalvar(evento) {
    evento.preventDefault()
    setOrigem('salvar')
    return protegido(handleSubmit(salvarRascunho, aoInvalido))
  }
  const aoConfirmar = () => {
    setOrigem('confirmar')
    return protegido(handleSubmit(abrirConfirmacao, aoInvalido))
  }

  async function confirmarVenda({ parcelas, primeiroVencimento }) {
    setErroModal('')
    try {
      const confirmada = await confirmar.mutateAsync({
        id: registro.id,
        versao: registro.versao,
        parcelas: Number(parcelas),
        primeiroVencimento,
      })
      irPara(`/vendas/${confirmada.id}`, {
        replace: true,
        state: { mensagem: `Venda nº ${confirmada.numero} confirmada.` },
      })
    } catch (falha) {
      tratarFalha(falha, { noModal: true })
    }
  }

  async function excluirRascunho() {
    try {
      await excluir.mutateAsync(registro.id)
      irPara('/vendas', { state: { mensagem: 'Rascunho excluído.' } })
    } catch (falha) {
      tratarFalha(falha)
    }
  }

  async function recarregar() {
    const dados = aoRecarregar
      ? await aoRecarregar()
      : registro && (await vendasApi.obter(registro.id)) // /vendas/nova depois do 1º salvamento
    if (dados?.status === STATUS_VENDA.RASCUNHO) {
      reset(deVenda(dados))
      setRegistro({ id: dados.id, versao: dados.versao })
    }
    setErro(null)
  }

  function cancelar() {
    if (isDirty) setModal('descartar')
    else irPara('/vendas')
  }

  function descartar() {
    if (bloqueio.state === 'blocked') return bloqueio.proceed()
    irPara('/vendas')
  }

  function manterEdicao() {
    if (bloqueio.state === 'blocked') bloqueio.reset()
    setModal(null)
  }

  const invalido = (nome) => ({
    isInvalid: Boolean(errors[nome]),
    'aria-invalid': errors[nome] ? 'true' : 'false',
    'aria-describedby': errors[nome] ? `venda-${nome}-erro` : undefined,
  })
  const feedback = (nome) => (
    <Form.Control.Feedback type="invalid" id={`venda-${nome}-erro`}>
      {errors[nome]?.message}
    </Form.Control.Feedback>
  )

  // Os modais ficam FORA do <Form>: eventos de portais borbulham na árvore do React e o `submit`
  // do modal de parcelas dispararia o salvamento do formulário da venda.
  return (
    <>
      <Form noValidate onSubmit={aoSalvar}>
        {aviso && (
          <Alert variant="success" role="status">
            {aviso}
          </Alert>
        )}
        {erro && (
          <ErrorAlert
            acao={
              erro.tipo === 'recarregar'
                ? { rotulo: 'Recarregar dados', aoClicar: recarregar }
                : null
            }
          >
            {erro.texto}
            {erro.tipo === 'empresa' && (
              <>
                {' '}
                <Link to="/empresa">Ir para os dados da empresa</Link>
              </>
            )}
          </ErrorAlert>
        )}

        <Controller
          name="cliente"
          control={control}
          render={({ field: { value, onChange } }) => (
            <div className="mb-3">
              <ClienteSelect
                id="venda-cliente"
                label="Cliente"
                obrigatorio
                value={value}
                onChange={onChange}
                invalid={Boolean(errors.cliente)}
                mensagemErro={errors.cliente?.message}
              />
            </div>
          )}
        />

        <Form.Group className="mb-3" controlId="venda-dataVenda">
          <Form.Label>
            Data da venda <span aria-hidden="true">*</span>
          </Form.Label>
          <Form.Control
            type="date"
            aria-required="true"
            {...invalido('dataVenda')}
            {...register('dataVenda')}
          />
          {feedback('dataVenda')}
        </Form.Group>

        <Form.Group className="mb-4" controlId="venda-observacao">
          <Form.Label>Observação</Form.Label>
          <Form.Control
            as="textarea"
            rows={3}
            maxLength={MAX_OBSERVACAO}
            aria-describedby={
              errors.observacao
                ? 'venda-observacao-erro venda-observacao-contador'
                : 'venda-observacao-contador'
            }
            isInvalid={Boolean(errors.observacao)}
            {...register('observacao')}
          />
          {feedback('observacao')}
          <Form.Text id="venda-observacao-contador">
            {observacao.length}/{MAX_OBSERVACAO}
          </Form.Text>
        </Form.Group>

        <ItensVendaTabela control={control} errors={errors} />

        <div className="d-flex flex-wrap gap-2">
          <Button type="submit" variant="primary" disabled={ocupado}>
            {salvar.isPending && origem === 'salvar' ? (
              <>
                <Spinner
                  as="span"
                  animation="border"
                  size="sm"
                  aria-hidden="true"
                  className="me-2"
                />
                Salvando…
              </>
            ) : (
              'Salvar rascunho'
            )}
          </Button>
          <Button variant="success" onClick={aoConfirmar} disabled={ocupado}>
            {salvar.isPending && origem === 'confirmar' ? (
              <>
                <Spinner
                  as="span"
                  animation="border"
                  size="sm"
                  aria-hidden="true"
                  className="me-2"
                />
                Salvando…
              </>
            ) : (
              'Confirmar venda'
            )}
          </Button>
          {comRegistro && (
            <Button
              variant="outline-danger"
              onClick={() => setModal('excluir')}
              disabled={ocupado}
            >
              Excluir rascunho
            </Button>
          )}
          <Button variant="outline-dark" onClick={cancelar} disabled={ocupado}>
            Cancelar
          </Button>
        </div>
      </Form>
      {modal === 'confirmar' && (
        <ConfirmarVendaModal
          aberto
          dataVenda={dataVenda}
          carregando={confirmar.isPending}
          erro={erroModal}
          aoConfirmar={confirmarVenda}
          aoVoltar={() => setModal(null)}
        />
      )}
      <ConfirmModal
        aberto={modal === 'excluir'}
        titulo="Excluir rascunho"
        rotuloConfirmar="Excluir rascunho"
        carregando={excluir.isPending}
        aoConfirmar={excluirRascunho}
        aoCancelar={() => setModal(null)}
      >
        Este rascunho será excluído e não poderá ser recuperado.
      </ConfirmModal>
      <ConfirmModal
        aberto={pedindoDescarte}
        titulo="Descartar alterações?"
        rotuloConfirmar="Descartar alterações"
        rotuloCancelar="Continuar editando"
        aoConfirmar={descartar}
        aoCancelar={manterEdicao}
      >
        Há alterações não salvas nesta venda. Se sair agora, elas serão
        perdidas.
      </ConfirmModal>
    </>
  )
}

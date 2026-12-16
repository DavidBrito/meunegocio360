import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useRef } from 'react'
import Button from 'react-bootstrap/Button'
import Form from 'react-bootstrap/Form'
import Modal from 'react-bootstrap/Modal'
import Spinner from 'react-bootstrap/Spinner'
import { useForm, useWatch } from 'react-hook-form'
import { formatarData } from '../datas.js'
import { confirmacaoSchema, MAX_PARCELAS } from '../schemas.js'

const OPCOES_PARCELAS = Array.from({ length: MAX_PARCELAS }, (_, i) => i + 1)

/**
 * Condições de pagamento da confirmação (RF-FE-007): parcelas (1 a 12) e primeiro vencimento (não
 * anterior à data da venda). O frontend NÃO calcula nem mostra o valor de cada parcela: o que vale
 * é o que o servidor devolve em `contasReceber`.
 */
export default function ConfirmarVendaModal({
  aberto,
  dataVenda,
  carregando,
  erro,
  aoConfirmar,
  aoVoltar,
}) {
  const schema = useMemo(() => confirmacaoSchema(dataVenda), [dataVenda])
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { parcelas: '1', primeiroVencimento: dataVenda },
  })
  const parcelas = useWatch({ control, name: 'parcelas' })
  const vencimento = useWatch({ control, name: 'primeiroVencimento' })
  const enviando = useRef(false) // impede envio duplicado antes do próximo render

  // O `handleSubmit` é criado no envio (não na renderização), pois a guarda usa uma ref.
  async function enviar(evento) {
    evento.preventDefault()
    if (enviando.current) return
    enviando.current = true
    try {
      await handleSubmit((valores) => aoConfirmar(valores))(evento)
    } finally {
      enviando.current = false
    }
  }

  const invalido = (nome) => ({
    isInvalid: Boolean(errors[nome]),
    'aria-invalid': errors[nome] ? 'true' : 'false',
    'aria-describedby': errors[nome] ? `confirmar-${nome}-erro` : undefined,
  })

  return (
    <Modal show={aberto} onHide={carregando ? undefined : aoVoltar} centered>
      <Form noValidate onSubmit={enviar}>
        <Modal.Header closeButton={!carregando}>
          <Modal.Title as="h2" className="h4">
            Confirmar venda
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Group className="mb-3" controlId="confirmar-parcelas">
            <Form.Label>Parcelas</Form.Label>
            <Form.Select {...invalido('parcelas')} {...register('parcelas')}>
              {OPCOES_PARCELAS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Form.Select>
            <Form.Control.Feedback type="invalid" id="confirmar-parcelas-erro">
              {errors.parcelas?.message}
            </Form.Control.Feedback>
          </Form.Group>
          <Form.Group className="mb-3" controlId="confirmar-primeiroVencimento">
            <Form.Label>Primeiro vencimento</Form.Label>
            <Form.Control
              type="date"
              min={dataVenda}
              {...invalido('primeiroVencimento')}
              {...register('primeiroVencimento')}
            />
            <Form.Control.Feedback
              type="invalid"
              id="confirmar-primeiroVencimento-erro"
            >
              {errors.primeiroVencimento?.message}
            </Form.Control.Feedback>
          </Form.Group>
          <p className="mb-0">
            A venda gerará {parcelas} conta(s) a receber, a primeira com
            vencimento em {formatarData(vencimento)}.
          </p>
          {erro && (
            <div role="alert" className="alert alert-danger mt-3 mb-0">
              {erro}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="outline-dark"
            onClick={aoVoltar}
            disabled={carregando}
          >
            Voltar
          </Button>
          <Button type="submit" variant="primary" disabled={carregando}>
            {carregando && (
              <Spinner
                as="span"
                animation="border"
                size="sm"
                aria-hidden="true"
                className="me-2"
              />
            )}
            Confirmar venda
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

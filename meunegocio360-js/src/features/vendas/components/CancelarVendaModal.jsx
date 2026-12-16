import { zodResolver } from '@hookform/resolvers/zod'
import { useRef } from 'react'
import Button from 'react-bootstrap/Button'
import Form from 'react-bootstrap/Form'
import Modal from 'react-bootstrap/Modal'
import Spinner from 'react-bootstrap/Spinner'
import { useForm, useWatch } from 'react-hook-form'
import { cancelamentoSchema, MAX_MOTIVO } from '../schemas.js'

/**
 * Cancelamento de venda confirmada (RF-FE-007): explica a consequência e exige o motivo (5 a 300
 * caracteres). O modal só fecha por escolha ou sucesso; erro de negócio (ex.: conta já paga) fica
 * dentro dele. `acaoErro` = { rotulo, aoClicar } (ex.: "Recarregar dados").
 */
export default function CancelarVendaModal({
  aberto,
  carregando,
  erro,
  acaoErro = null,
  aoConfirmar,
  aoVoltar,
}) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(cancelamentoSchema),
    defaultValues: { motivo: '' },
  })
  const motivo = useWatch({ control, name: 'motivo' })
  const enviando = useRef(false) // impede envio duplicado antes do próximo render

  // O `handleSubmit` é criado no envio (não na renderização), pois a guarda usa uma ref.
  async function enviar(evento) {
    evento.preventDefault()
    if (enviando.current) return
    enviando.current = true
    try {
      await handleSubmit((valores) => aoConfirmar(valores.motivo))(evento)
    } finally {
      enviando.current = false
    }
  }

  return (
    <Modal show={aberto} onHide={carregando ? undefined : aoVoltar} centered>
      <Form noValidate onSubmit={enviar}>
        <Modal.Header closeButton={!carregando}>
          <Modal.Title as="h2" className="h4">
            Cancelar venda
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>
            As contas a receber em aberto desta venda também serão canceladas.
            Esta ação não pode ser desfeita.
          </p>
          <Form.Group controlId="cancelar-motivo">
            <Form.Label>
              Motivo <span aria-hidden="true">*</span>
            </Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              maxLength={MAX_MOTIVO}
              aria-required="true"
              isInvalid={Boolean(errors.motivo)}
              aria-invalid={errors.motivo ? 'true' : 'false'}
              aria-describedby={
                errors.motivo
                  ? 'cancelar-motivo-erro cancelar-motivo-contador'
                  : 'cancelar-motivo-contador'
              }
              {...register('motivo')}
            />
            <Form.Control.Feedback type="invalid" id="cancelar-motivo-erro">
              {errors.motivo?.message}
            </Form.Control.Feedback>
            <Form.Text id="cancelar-motivo-contador">
              {motivo.length}/{MAX_MOTIVO}
            </Form.Text>
          </Form.Group>
          {erro && (
            <div role="alert" className="alert alert-danger mt-3 mb-0">
              <div>{erro}</div>
              {acaoErro && (
                <Button
                  variant="outline-dark"
                  size="sm"
                  className="mt-2"
                  onClick={acaoErro.aoClicar}
                >
                  {acaoErro.rotulo}
                </Button>
              )}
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
          <Button type="submit" variant="danger" disabled={carregando}>
            {carregando && (
              <Spinner
                as="span"
                animation="border"
                size="sm"
                aria-hidden="true"
                className="me-2"
              />
            )}
            Cancelar venda
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

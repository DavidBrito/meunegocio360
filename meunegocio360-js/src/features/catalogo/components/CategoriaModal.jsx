import { useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import Form from 'react-bootstrap/Form'
import Modal from 'react-bootstrap/Modal'
import Spinner from 'react-bootstrap/Spinner'
import { CATEGORIA } from '../config.js'

const MSG_NOME = 'O nome deve ter entre 2 e 80 caracteres.'

/**
 * Criar ou renomear uma categoria (RF-FE-005). `categoria` = null cria; com `categoria` renomeia
 * (envia a `versao` lida). Erros por `code`: nome repetido no campo, conflito de versão com
 * **Recarregar dados**. Remonte com `key` ao abrir para zerar o estado.
 */
export default function CategoriaModal({
  categoria = null,
  aoSalvar,
  aoFechar,
  aoNegar,
}) {
  const salvar = CATEGORIA.hooks.useSalvar(categoria?.id ?? null)
  const [nome, setNome] = useState(categoria?.nome ?? '')
  const [versao, setVersao] = useState(categoria?.versao)
  const [erroNome, setErroNome] = useState(null)
  const [alerta, setAlerta] = useState(null)

  async function enviar(evento) {
    evento.preventDefault()
    if (salvar.isPending) return
    const texto = nome.trim()
    if (texto.length === 0) return setErroNome('Informe o nome.')
    if (texto.length < 2 || texto.length > 80) return setErroNome(MSG_NOME)
    setErroNome(null)
    setAlerta(null)
    try {
      await salvar.mutateAsync({ nome: texto, versao })
      aoSalvar(categoria ? 'Categoria renomeada.' : 'Categoria criada.')
    } catch (falha) {
      if (falha.code === CATEGORIA.codigos.duplicado)
        setErroNome('Já existe uma categoria com este nome.')
      else if (falha.code === 'VALIDATION_ERROR')
        setErroNome(falha.errors?.[0]?.message ?? MSG_NOME)
      else if (falha.code === 'VERSION_CONFLICT') setAlerta('conflito')
      else if (falha.code === CATEGORIA.codigos.naoEncontrado)
        setAlerta('inexistente')
      else if (falha.code === 'COMPANY_NOT_ACTIVE') setAlerta('empresa')
      else if (falha.code === 'ACCESS_DENIED') aoNegar?.()
      else setAlerta('rede')
    }
  }

  async function recarregar() {
    const atual = await CATEGORIA.api.obter(categoria.id).catch(() => null)
    if (atual) {
      setNome(atual.nome)
      setVersao(atual.versao)
      setAlerta(null)
    } else setAlerta('rede')
  }

  const textos = {
    conflito:
      'Esta categoria foi alterada por outra pessoa. Recarregue para ver a versão atual.',
    inexistente: 'Esta categoria não existe mais.',
    empresa: 'Cadastre ou ative a empresa para continuar.',
    rede: 'Não foi possível salvar agora. Verifique sua conexão e tente novamente.',
  }

  return (
    <Modal show onHide={salvar.isPending ? undefined : aoFechar} centered>
      <Form noValidate onSubmit={enviar}>
        <Modal.Header closeButton={!salvar.isPending}>
          <Modal.Title as="h2" className="h5">
            {categoria ? 'Renomear categoria' : 'Nova categoria'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {alerta && (
            <Alert variant="danger" role="alert">
              {textos[alerta]}{' '}
              {alerta === 'conflito' && (
                <Alert.Link as="button" type="button" onClick={recarregar}>
                  Recarregar dados
                </Alert.Link>
              )}
            </Alert>
          )}
          <Form.Group controlId="categoria-nome">
            <Form.Label>
              Nome <span aria-hidden="true">*</span>
            </Form.Label>
            <Form.Control
              type="text"
              autoComplete="off"
              autoFocus
              aria-required="true"
              value={nome}
              isInvalid={Boolean(erroNome)}
              aria-invalid={erroNome ? 'true' : 'false'}
              aria-describedby={erroNome ? 'categoria-nome-erro' : undefined}
              onChange={(e) => setNome(e.target.value)}
            />
            <Form.Control.Feedback type="invalid" id="categoria-nome-erro">
              {erroNome}
            </Form.Control.Feedback>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="outline-dark"
            onClick={aoFechar}
            disabled={salvar.isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={salvar.isPending}>
            {salvar.isPending ? (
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
              'Salvar'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

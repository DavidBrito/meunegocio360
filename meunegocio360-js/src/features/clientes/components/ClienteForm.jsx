import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import Form from 'react-bootstrap/Form'
import Spinner from 'react-bootstrap/Spinner'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router'
import {
  mascaraDocumento,
  mascaraTelefone,
  somenteDigitos,
  TIPOS_PESSOA,
} from '../../../shared/lib/documentos.js'
import DocumentoInput from '../../../shared/ui/DocumentoInput.jsx'
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx'
import MaskedInput from '../../../shared/ui/MaskedInput.jsx'
import { useSalvarCliente } from '../hooks/useClientesMutations.js'
import {
  clienteSchema,
  deCliente,
  paraPayload,
  VALORES_INICIAIS,
} from '../schemas.js'

const CAMPOS = ['tipoPessoa', 'nome', 'documento', 'email', 'telefone']
const CAPACIDADE = { FISICA: 11, JURIDICA: 14 }

const MENSAGENS = {
  conflito:
    'Os dados do cliente foram alterados por outra pessoa. Recarregue para ver a versão atual; o que você digitou continua aqui até você escolher.',
  rede: 'Não foi possível salvar agora. Verifique sua conexão e tente novamente. O que você digitou foi mantido.',
  generico:
    'Não foi possível salvar o cliente. Revise os campos e tente novamente.',
}

/**
 * Formulário de cadastro (sem `cliente`) e de edição (com `cliente`). Erros tratados pelo
 * `code` da API (RNF-FE-14/29). Ao trocar o tipo de pessoa o documento é re-mascarado,
 * revalidado e, se o tamanho for incompatível, limpo com aviso (RF-FE-003).
 */
export default function ClienteForm({
  cliente = null,
  aoSalvar,
  aoRecarregar,
  aoNegar,
}) {
  const salvar = useSalvarCliente(cliente?.id ?? null)
  // Versão lida junto com os valores iniciais; só muda em "Recarregar dados".
  const [versao, setVersao] = useState(cliente?.versao)
  const [erro, setErro] = useState(null)
  const [aviso, setAviso] = useState(null)
  const enviando = useRef(false) // impede envio duplicado antes do próximo render

  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    getValues,
    reset,
    trigger,
    formState: { errors, isSubmitted },
  } = useForm({
    resolver: zodResolver(clienteSchema),
    defaultValues: cliente ? deCliente(cliente) : VALORES_INICIAIS,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })
  const tipo = useWatch({ control, name: 'tipoPessoa' })

  const enviar = handleSubmit(async (valores) => {
    setErro(null)
    try {
      const salvo = await salvar.mutateAsync({
        ...paraPayload(valores),
        versao,
      })
      aoSalvar?.(salvo)
    } catch (falha) {
      tratarFalha(falha)
    }
  })

  // Segundo clique antes do primeiro terminar não gera nova requisição (RNF-FE-25).
  async function aoSubmeter(evento) {
    evento.preventDefault()
    if (enviando.current) return
    enviando.current = true
    try {
      await enviar(evento)
    } finally {
      enviando.current = false
    }
  }

  function tratarFalha(falha) {
    if (falha.code === 'CUSTOMER_DOCUMENT_DUPLICATE') {
      setError('documento', {
        type: 'server',
        message:
          'Já existe um cliente com este documento. Ele pode estar inativo; busque por ele e reative.',
      })
      setFocus('documento')
    } else if (falha.code === 'COMPANY_NOT_ACTIVE') {
      setErro('empresa')
    } else if (falha.code === 'VERSION_CONFLICT') {
      setErro('conflito')
    } else if (falha.code === 'CUSTOMER_NOT_FOUND') {
      setErro('inexistente')
    } else if (falha.code === 'ACCESS_DENIED') {
      aoNegar?.()
    } else if (falha.code === 'VALIDATION_ERROR') {
      const doServidor = falha.errors.filter((item) =>
        CAMPOS.includes(item.field),
      )
      doServidor.forEach((item) =>
        setError(item.field, { type: 'server', message: item.message }),
      )
      if (doServidor.length > 0) setFocus(doServidor[0].field)
      else setErro('generico')
    } else {
      setErro('rede')
    }
  }

  async function recarregar() {
    const dados = await aoRecarregar?.()
    if (dados) {
      reset(deCliente(dados))
      setVersao(dados.versao)
    }
    setErro(null)
  }

  function aoTrocarTipo(evento) {
    const novoTipo = evento.target.value
    const digitos = somenteDigitos(getValues('documento'))
    if (digitos.length > CAPACIDADE[novoTipo]) {
      setValue('documento', '')
      setAviso(
        'O documento foi limpo porque o tamanho não é compatível com o novo tipo de pessoa.',
      )
    } else {
      setValue('documento', mascaraDocumento(novoTipo, digitos))
      setAviso(null)
    }
    if (isSubmitted) trigger('documento') // revalida pelo novo tipo
  }

  const acao = {
    conflito: { rotulo: 'Recarregar dados', aoClicar: recarregar },
    rede: {
      rotulo: 'Tentar novamente',
      aoClicar: aoSubmeter,
      desabilitado: salvar.isPending,
    },
  }[erro]

  const invalido = (nome) => ({
    isInvalid: Boolean(errors[nome]),
    'aria-invalid': errors[nome] ? 'true' : 'false',
    'aria-describedby': errors[nome] ? `cliente-${nome}-erro` : undefined,
  })
  const feedback = (nome) => (
    <Form.Control.Feedback type="invalid" id={`cliente-${nome}-erro`}>
      {errors[nome]?.message}
    </Form.Control.Feedback>
  )
  const rotuloDocumento = tipo === TIPOS_PESSOA.JURIDICA ? 'CNPJ' : 'CPF'

  return (
    <Form
      noValidate
      onSubmit={aoSubmeter}
      aria-label={cliente ? 'Editar cliente' : 'Cadastrar cliente'}
    >
      {erro === 'empresa' && (
        <Alert variant="danger" className="mb-3">
          Cadastre ou ative a empresa para continuar.{' '}
          <Alert.Link as={Link} to="/empresa">
            Ir para a empresa
          </Alert.Link>
        </Alert>
      )}
      {erro === 'inexistente' && (
        <Alert variant="danger" className="mb-3">
          Este cliente não existe mais; ele pode ter sido excluído por outra
          pessoa.{' '}
          <Alert.Link as={Link} to="/clientes">
            Voltar para a lista de clientes
          </Alert.Link>
        </Alert>
      )}
      {erro && erro !== 'empresa' && erro !== 'inexistente' && (
        <ErrorAlert acao={acao} className="mb-3">
          {MENSAGENS[erro]}
        </ErrorAlert>
      )}
      <p className="text-body-secondary">
        Campos marcados com * são obrigatórios.
      </p>

      <fieldset className="mb-3">
        <legend className="fs-6 fw-normal">
          Tipo de pessoa <span aria-hidden="true">*</span>
        </legend>
        <div>
          <Form.Check
            inline
            type="radio"
            id="cliente-tipo-fisica"
            label="Pessoa física"
            value={TIPOS_PESSOA.FISICA}
            {...invalido('tipoPessoa')}
            {...register('tipoPessoa', { onChange: aoTrocarTipo })}
          />
          <Form.Check
            inline
            type="radio"
            id="cliente-tipo-juridica"
            label="Pessoa jurídica"
            value={TIPOS_PESSOA.JURIDICA}
            {...invalido('tipoPessoa')}
            {...register('tipoPessoa', { onChange: aoTrocarTipo })}
          />
        </div>
        {errors.tipoPessoa && (
          <div className="text-danger small" id="cliente-tipoPessoa-erro">
            {errors.tipoPessoa.message}
          </div>
        )}
      </fieldset>

      <Form.Group className="mb-3" controlId="cliente-nome">
        <Form.Label>
          {tipo === TIPOS_PESSOA.JURIDICA ? 'Razão social' : 'Nome'}{' '}
          <span aria-hidden="true">*</span>
        </Form.Label>
        <Form.Control
          type="text"
          autoComplete="off"
          aria-required="true"
          {...invalido('nome')}
          {...register('nome')}
        />
        {feedback('nome')}
      </Form.Group>

      <Form.Group className="mb-3" controlId="cliente-documento">
        <Form.Label>
          {rotuloDocumento} <span aria-hidden="true">*</span>
        </Form.Label>
        <Controller
          name="documento"
          control={control}
          render={({ field: { ref, value, onChange, onBlur, name } }) => (
            <DocumentoInput
              tipo={tipo}
              inputRef={ref}
              value={value}
              onChange={(v) => {
                setAviso(null)
                onChange(v)
              }}
              onBlur={onBlur}
              name={name}
              aria-required="true"
              {...invalido('documento')}
            />
          )}
        />
        {feedback('documento')}
        {aviso && (
          <div role="status" className="form-text text-warning-emphasis">
            {aviso}
          </div>
        )}
      </Form.Group>

      <Form.Group className="mb-3" controlId="cliente-email">
        <Form.Label>E-mail</Form.Label>
        <Form.Control
          type="email"
          autoComplete="email"
          {...invalido('email')}
          {...register('email')}
        />
        {feedback('email')}
      </Form.Group>

      <Form.Group className="mb-4" controlId="cliente-telefone">
        <Form.Label>Telefone</Form.Label>
        <Controller
          name="telefone"
          control={control}
          render={({ field: { ref, value, onChange, onBlur, name } }) => (
            <MaskedInput
              mascara={mascaraTelefone}
              inputRef={ref}
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              name={name}
              type="tel"
              autoComplete="tel"
              placeholder="(00) 00000-0000"
              {...invalido('telefone')}
            />
          )}
        />
        {feedback('telefone')}
      </Form.Group>

      <div className="d-flex flex-wrap gap-2">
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
        <Button
          as={Link}
          to="/clientes"
          variant="outline-dark"
          disabled={salvar.isPending}
        >
          Cancelar
        </Button>
      </div>
    </Form>
  )
}

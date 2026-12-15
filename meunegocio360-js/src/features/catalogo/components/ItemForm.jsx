import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import Form from 'react-bootstrap/Form'
import Spinner from 'react-bootstrap/Spinner'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router'
import { colagemDecimal, mascaraMoeda } from '../../../shared/lib/moeda.js'
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx'
import MaskedInput from '../../../shared/ui/MaskedInput.jsx'
import { CATEGORIA, ITEM } from '../config.js'
import {
  deItem,
  itemSchema,
  paraPayload,
  VALORES_INICIAIS,
} from '../schemas.js'
import { ROTULOS_TIPO, TIPOS_ITEM, UNIDADE_PADRAO } from '../tipos.js'

const CAMPOS = [
  'tipo',
  'codigo',
  'nome',
  'descricao',
  'unidade',
  'preco',
  'categoriaId',
]
const LIMITE_DESCRICAO = 500
const FILTRO_CATEGORIAS = { situacao: 'ATIVO', pagina: 1, tamanho: 100 }

const MENSAGENS = {
  conflito:
    'Os dados do item foram alterados por outra pessoa. Recarregue para ver a versão atual; o que você digitou continua aqui até você escolher.',
  rede: 'Não foi possível salvar agora. Verifique sua conexão e tente novamente. O que você digitou foi mantido.',
  generico:
    'Não foi possível salvar o item. Revise os campos e tente novamente.',
  imutavel: 'O tipo do item não pode ser alterado depois de criado.',
}

/**
 * Formulário de cadastro (sem `item`) e de edição (com `item`) de produto ou serviço (RF-FE-005).
 * O tipo não muda depois de criado; a unidade sugerida acompanha o tipo na criação enquanto a
 * pessoa não a altera; o preço é digitado em reais e vai como decimal em texto (RNF-FE-28).
 * Não há campo de estoque mínimo (fora do escopo).
 */
export default function ItemForm({
  item = null,
  aoSalvar,
  aoRecarregar,
  aoNegar,
}) {
  const queryClient = useQueryClient()
  const salvar = ITEM.hooks.useSalvar(item?.id ?? null)
  const categorias = CATEGORIA.hooks.useBusca(FILTRO_CATEGORIAS)
  // Versão lida junto com os valores iniciais; só muda em "Recarregar dados".
  const [versao, setVersao] = useState(item?.versao)
  const [erro, setErro] = useState(null)
  const enviando = useRef(false) // impede envio duplicado antes do próximo render
  const edicao = Boolean(item)

  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    reset,
    formState: { errors, dirtyFields },
  } = useForm({
    resolver: zodResolver(itemSchema),
    defaultValues: item ? deItem(item) : VALORES_INICIAIS,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })
  const descricao = useWatch({ control, name: 'descricao' })

  // Categorias ativas e, na edição, a categoria atual do item mesmo se foi inativada depois: o
  // servidor deixa mantê-la (D-138), e sem ela na lista o salvar a apagaria em silêncio.
  // "(inativa)" só depois que as categorias carregaram: antes, o rótulo é o nome, sem juízo.
  const ativas = categorias.data?.content ?? []
  const atual = item?.categoria
  const opcoesCategoria =
    atual && !ativas.some((c) => c.id === atual.id)
      ? [
          ...ativas,
          {
            id: atual.id,
            nome: categorias.isSuccess ? `${atual.nome} (inativa)` : atual.nome,
          },
        ]
      : ativas

  const enviar = handleSubmit(async (valores) => {
    setErro(null)
    try {
      // Na edição o tipo é o do item (o campo está desabilitado).
      const payload = paraPayload({
        ...valores,
        tipo: item?.tipo ?? valores.tipo,
      })
      const salvo = await salvar.mutateAsync({ ...payload, versao })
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
    if (falha.code === ITEM.codigos.duplicado) {
      setError('codigo', {
        type: 'server',
        message: 'Já existe um item com este código.',
      })
      setFocus('codigo')
    } else if (falha.code === 'CATEGORY_INVALID') {
      // A categoria deixou de valer: o campo volta a "Sem categoria" (o que a tela mostra e o que
      // o próximo envio leva), em vez de reenviar o id inválido.
      setValue('categoriaId', '')
      setError('categoriaId', {
        type: 'server',
        message: 'Selecione uma categoria ativa.',
      })
      setFocus('categoriaId')
      queryClient.invalidateQueries({ queryKey: CATEGORIA.hooks.CHAVE })
    } else if (falha.code === 'ITEM_TYPE_IMMUTABLE') {
      setErro('imutavel')
    } else if (falha.code === 'COMPANY_NOT_ACTIVE') {
      setErro('empresa')
    } else if (falha.code === 'VERSION_CONFLICT') {
      setErro('conflito')
    } else if (falha.code === ITEM.codigos.naoEncontrado) {
      setErro('inexistente')
    } else if (falha.code === 'ACCESS_DENIED') {
      aoNegar?.()
    } else if (falha.code === 'VALIDATION_ERROR') {
      const doServidor = falha.errors.filter((e) => CAMPOS.includes(e.field))
      doServidor.forEach((e) =>
        setError(e.field, { type: 'server', message: e.message }),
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
      reset(deItem(dados))
      setVersao(dados.versao)
    }
    setErro(null)
  }

  // Criação: a unidade sugerida (UN/H) acompanha o tipo enquanto a pessoa não a alterou.
  function aoTrocarTipo(evento) {
    if (!edicao && !dirtyFields.unidade)
      setValue('unidade', UNIDADE_PADRAO[evento.target.value])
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
    'aria-describedby': errors[nome] ? `item-${nome}-erro` : undefined,
  })
  const feedback = (nome) => (
    <Form.Control.Feedback type="invalid" id={`item-${nome}-erro`}>
      {errors[nome]?.message}
    </Form.Control.Feedback>
  )

  return (
    <Form
      noValidate
      onSubmit={aoSubmeter}
      aria-label={edicao ? 'Editar item' : 'Cadastrar item'}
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
          Este item não existe mais; ele pode ter sido excluído por outra
          pessoa.{' '}
          <Alert.Link as={Link} to={ITEM.rota}>
            Voltar para o catálogo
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

      <fieldset className="mb-3" disabled={edicao}>
        <legend className="fs-6 fw-normal">
          Tipo <span aria-hidden="true">*</span>
        </legend>
        <div>
          {Object.values(TIPOS_ITEM).map((tipo) => (
            <Form.Check
              key={tipo}
              inline
              type="radio"
              id={`item-tipo-${tipo}`}
              label={ROTULOS_TIPO[tipo]}
              value={tipo}
              {...invalido('tipo')}
              {...register('tipo', { onChange: aoTrocarTipo })}
            />
          ))}
        </div>
        {edicao && (
          <div className="form-text">
            O tipo não pode ser alterado depois de criado.
          </div>
        )}
        {errors.tipo && (
          <div className="text-danger small" id="item-tipo-erro">
            {errors.tipo.message}
          </div>
        )}
      </fieldset>

      <Form.Group className="mb-3" controlId="item-codigo">
        <Form.Label>Código</Form.Label>
        <Form.Control
          type="text"
          autoComplete="off"
          {...invalido('codigo')}
          {...register('codigo')}
        />
        {feedback('codigo')}
      </Form.Group>

      <Form.Group className="mb-3" controlId="item-nome">
        <Form.Label>
          Nome <span aria-hidden="true">*</span>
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

      <Form.Group className="mb-3" controlId="item-descricao">
        <Form.Label>Descrição</Form.Label>
        <Form.Control
          as="textarea"
          rows={3}
          {...invalido('descricao')}
          aria-describedby={
            errors.descricao
              ? 'item-descricao-erro item-descricao-contador'
              : 'item-descricao-contador'
          }
          {...register('descricao')}
        />
        {feedback('descricao')}
        <Form.Text id="item-descricao-contador">
          {descricao.length}/{LIMITE_DESCRICAO} caracteres
        </Form.Text>
      </Form.Group>

      <Form.Group className="mb-3" controlId="item-categoriaId">
        <Form.Label>Categoria</Form.Label>
        <Form.Select {...invalido('categoriaId')} {...register('categoriaId')}>
          <option value="">Sem categoria</option>
          {opcoesCategoria.map((categoria) => (
            <option key={categoria.id} value={categoria.id}>
              {categoria.nome}
            </option>
          ))}
        </Form.Select>
        {feedback('categoriaId')}
        {categorias.isError && (
          <Form.Text className="d-block text-danger" role="alert">
            Não foi possível carregar as categorias.{' '}
            <Button
              variant="link"
              size="sm"
              className="p-0 align-baseline"
              onClick={() => categorias.refetch()}
            >
              Tentar novamente
            </Button>
          </Form.Text>
        )}
        <Form.Text>
          Só categorias ativas podem ser escolhidas. Gerencie-as em{' '}
          <Link to={CATEGORIA.rota}>Categorias</Link>.
        </Form.Text>
      </Form.Group>

      <Form.Group className="mb-3" controlId="item-unidade">
        <Form.Label>
          Unidade <span aria-hidden="true">*</span>
        </Form.Label>
        <Form.Control
          type="text"
          autoComplete="off"
          maxLength={6}
          aria-required="true"
          {...invalido('unidade')}
          {...register('unidade', {
            onChange: (evento) =>
              setValue('unidade', evento.target.value.toUpperCase(), {
                shouldDirty: true,
              }),
          })}
        />
        {feedback('unidade')}
      </Form.Group>

      <Form.Group className="mb-4" controlId="item-preco">
        <Form.Label>
          Preço (R$) <span aria-hidden="true">*</span>
        </Form.Label>
        <Controller
          name="preco"
          control={control}
          render={({ field: { ref, value, onChange, onBlur, name } }) => (
            <MaskedInput
              mascara={mascaraMoeda}
              inputRef={ref}
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              onPaste={(evento) => {
                // Preço colado no formato da API ("89.90") é decimal, não milhar.
                const decimal = colagemDecimal(
                  evento.clipboardData.getData('text'),
                )
                if (decimal === null) return
                evento.preventDefault()
                onChange(mascaraMoeda(decimal))
              }}
              name={name}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              aria-required="true"
              {...invalido('preco')}
            />
          )}
        />
        {feedback('preco')}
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
          to={ITEM.rota}
          variant="outline-dark"
          disabled={salvar.isPending}
        >
          Cancelar
        </Button>
      </div>
    </Form>
  )
}

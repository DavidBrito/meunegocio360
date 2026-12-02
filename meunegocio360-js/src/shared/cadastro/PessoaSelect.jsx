import { useId, useRef, useState } from 'react'
import Button from 'react-bootstrap/Button'
import Form from 'react-bootstrap/Form'
import { formatarDocumento } from '../lib/documentos.js'
import { useDebouncedValue } from '../lib/useDebouncedValue.js'

const MINIMO_CARACTERES = 2

/**
 * Seletor de cliente ou fornecedor para qualquer tela (RF-FE-003/004). Padrão ARIA de *combobox*
 * com lista de sugestões: busca por nome ou documento, *debounce* de 400 ms, a partir de 2
 * caracteres, somente registros ATIVOS (`size=10`). Usa a MESMA busca da lista (`useBusca`).
 * Teclado: setas navegam, Enter seleciona, Esc fecha, Tab sai.
 * `onChange` recebe `{ id, nome, documento }` (ou `null` ao limpar o texto).
 * `mensagemErro` (com `invalid`) aparece abaixo do campo e é ligada a ele por `aria-describedby`.
 */
export default function PessoaSelect({
  config,
  value = null,
  onChange,
  label = config.Singular,
  invalid = false,
  mensagemErro = '',
  disabled = false,
  id,
}) {
  const gerado = useId()
  const base = id ?? `${config.chave}-select-${gerado}`
  const idLista = `${base}-lista`
  const idDica = `${base}-dica`
  const idErro = `${base}-erro`
  const campo = useRef(null)
  const [texto, setTexto] = useState(value?.nome ?? '')
  const [aberto, setAberto] = useState(false)
  const [indiceAtivo, setIndiceAtivo] = useState(0)

  // `value` trocado por fora (ex.: reset do formulário pai) atualiza o texto. Compara pelo `id`
  // (o pai pode criar um objeto novo a cada render). Se virou `null` enquanto a pessoa digita,
  // foi o próprio `aoDigitar` que limpou a seleção: o texto fica.
  const idValor = value?.id ?? null
  const [idAnterior, setIdAnterior] = useState(idValor)
  if (idValor !== idAnterior) {
    setIdAnterior(idValor)
    if (value) setTexto(value.nome)
    else if (!aberto) setTexto('')
  }
  const termo = useDebouncedValue(texto.trim(), 400)
  // Só pesquisa quando a pessoa está digitando (não ao exibir o registro já escolhido).
  const digitando = aberto && texto.trim().length >= MINIMO_CARACTERES
  const busca = config.hooks.useBusca({
    q: termo,
    situacao: 'ATIVO',
    pagina: 1,
    tamanho: 10,
    habilitado: digitando && termo.length >= MINIMO_CARACTERES,
  })

  const itens = busca.data?.content ?? []
  const buscando = digitando && (busca.isFetching || termo !== texto.trim())
  const indice = Math.min(indiceAtivo, Math.max(itens.length - 1, 0))
  const listaVisivel = aberto && digitando && !buscando && itens.length > 0

  let anuncio = ''
  if (digitando) {
    if (busca.isError) anuncio = 'Erro ao buscar.'
    else if (buscando) anuncio = 'Buscando…'
    else if (itens.length === 0)
      anuncio = `Nenhum ${config.singular} encontrado.`
    else
      anuncio = `${itens.length} ${itens.length === 1 ? `${config.singular} encontrado` : `${config.plural} encontrados`}.`
  }

  function selecionar(registro) {
    if (!registro) return
    setTexto(registro.nome)
    setAberto(false)
    onChange?.({
      id: registro.id,
      nome: registro.nome,
      documento: registro.documento,
    })
  }

  function aoDigitar(evento) {
    setTexto(evento.target.value)
    setAberto(true)
    setIndiceAtivo(0)
    if (value) onChange?.(null) // texto novo invalida a seleção anterior
  }

  function aoTeclar(evento) {
    if (evento.key === 'ArrowDown') {
      evento.preventDefault()
      setAberto(true)
      // Sem itens (buscando ou nenhum resultado) o índice fica em 0, nunca em -1.
      setIndiceAtivo(Math.max(Math.min(indice + 1, itens.length - 1), 0))
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault()
      setIndiceAtivo(Math.max(indice - 1, 0))
    } else if (evento.key === 'Enter' && listaVisivel) {
      evento.preventDefault()
      selecionar(itens[indice])
    } else if (evento.key === 'Escape') {
      setAberto(false)
    }
  }

  // Fecha só quando o foco sai do componente inteiro: o "Tentar novamente" abaixo do campo
  // precisa continuar montado quando recebe o foco (Tab ou clique).
  function aoSairDoComponente(evento) {
    if (!evento.currentTarget.contains(evento.relatedTarget)) setAberto(false)
  }

  return (
    <div className="position-relative" onBlur={aoSairDoComponente}>
      <Form.Label htmlFor={base}>{label}</Form.Label>
      <Form.Control
        ref={campo}
        id={base}
        type="text"
        role="combobox"
        autoComplete="off"
        value={texto}
        disabled={disabled}
        isInvalid={invalid}
        aria-invalid={invalid ? 'true' : 'false'}
        aria-describedby={
          invalid && mensagemErro ? `${idDica} ${idErro}` : idDica
        }
        aria-expanded={listaVisivel}
        aria-controls={idLista}
        aria-autocomplete="list"
        aria-activedescendant={
          listaVisivel ? `${base}-opcao-${indice}` : undefined
        }
        onChange={aoDigitar}
        onKeyDown={aoTeclar}
        onFocus={() => setAberto(true)}
      />
      {invalid && mensagemErro && (
        <Form.Control.Feedback type="invalid" id={idErro}>
          {mensagemErro}
        </Form.Control.Feedback>
      )}
      <Form.Text id={idDica}>
        Digite ao menos {MINIMO_CARACTERES} caracteres do nome ou do documento.
      </Form.Text>

      <ul
        id={idLista}
        role="listbox"
        aria-label={`Sugestões de ${label.toLowerCase()}`}
        className="list-group position-absolute w-100 shadow-sm mt-1 z-3"
        hidden={!listaVisivel}
      >
        {listaVisivel &&
          itens.map((registro, i) => (
            <li
              key={registro.id}
              id={`${base}-opcao-${i}`}
              role="option"
              aria-selected={i === indice}
              className={`list-group-item list-group-item-action${i === indice ? ' active' : ''}`}
              // onMouseDown: seleciona antes do `blur` do campo fechar a lista.
              onMouseDown={(e) => {
                e.preventDefault()
                selecionar(registro)
              }}
            >
              <div>{registro.nome}</div>
              <small>{formatarDocumento(registro.documento)}</small>
            </li>
          ))}
      </ul>

      <div aria-live="polite" className="visually-hidden">
        {anuncio}
      </div>
      {digitando && !listaVisivel && (
        <div className="form-text">
          {busca.isError ? (
            <>
              Erro ao buscar.{' '}
              <Button
                variant="link"
                size="sm"
                className="p-0"
                onClick={() => {
                  busca.refetch()
                  campo.current?.focus() // o botão some quando a busca volta
                }}
              >
                Tentar novamente
              </Button>
            </>
          ) : buscando ? (
            'Buscando…'
          ) : (
            `Nenhum ${config.singular} encontrado.`
          )}
        </div>
      )}
    </div>
  )
}

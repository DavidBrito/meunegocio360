import { useId, useState } from 'react'
import Button from 'react-bootstrap/Button'
import Form from 'react-bootstrap/Form'
import { formatarDocumento } from '../../../shared/lib/documentos.js'
import { useDebouncedValue } from '../../../shared/lib/useDebouncedValue.js'
import { useBuscaClientes } from '../hooks/useBuscaClientes.js'

const MINIMO_CARACTERES = 2

/**
 * Seletor de cliente para qualquer tela (RF-FE-003). Padrão ARIA de *combobox* com lista de
 * sugestões: busca por nome ou documento, *debounce* de 400 ms, a partir de 2 caracteres,
 * somente clientes ATIVOS (`size=10`). Usa a MESMA busca da lista (`useBuscaClientes`).
 * Teclado: setas navegam, Enter seleciona, Esc fecha, Tab sai.
 * `onChange` recebe `{ id, nome, documento }` (ou `null` ao limpar o texto).
 */
export default function ClienteSelect({
  value = null,
  onChange,
  label = 'Cliente',
  invalid = false,
  disabled = false,
  id,
}) {
  const gerado = useId()
  const base = id ?? `cliente-select-${gerado}`
  const idLista = `${base}-lista`
  const [texto, setTexto] = useState(value?.nome ?? '')
  const [aberto, setAberto] = useState(false)
  const [indiceAtivo, setIndiceAtivo] = useState(0)
  const termo = useDebouncedValue(texto.trim(), 400)
  // Só pesquisa quando a pessoa está digitando (não ao exibir o cliente já escolhido).
  const digitando = aberto && texto.trim().length >= MINIMO_CARACTERES
  const busca = useBuscaClientes({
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
    else if (itens.length === 0) anuncio = 'Nenhum cliente encontrado.'
    else
      anuncio = `${itens.length} ${itens.length === 1 ? 'cliente encontrado' : 'clientes encontrados'}.`
  }

  function selecionar(cliente) {
    setTexto(cliente.nome)
    setAberto(false)
    onChange?.({
      id: cliente.id,
      nome: cliente.nome,
      documento: cliente.documento,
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
      setIndiceAtivo(Math.min(indice + 1, itens.length - 1))
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault()
      setIndiceAtivo(Math.max(indice - 1, 0))
    } else if (evento.key === 'Enter' && listaVisivel) {
      evento.preventDefault()
      selecionar(itens[indice])
    } else if (evento.key === 'Escape') {
      setAberto(false)
    } else if (evento.key === 'Tab') {
      setAberto(false)
    }
  }

  return (
    <div className="position-relative">
      <Form.Label htmlFor={base}>{label}</Form.Label>
      <Form.Control
        id={base}
        type="text"
        role="combobox"
        autoComplete="off"
        value={texto}
        disabled={disabled}
        isInvalid={invalid}
        aria-invalid={invalid ? 'true' : 'false'}
        aria-expanded={listaVisivel}
        aria-controls={idLista}
        aria-autocomplete="list"
        aria-activedescendant={
          listaVisivel ? `${base}-opcao-${indice}` : undefined
        }
        onChange={aoDigitar}
        onKeyDown={aoTeclar}
        onFocus={() => setAberto(true)}
        onBlur={() => setAberto(false)}
      />
      <Form.Text>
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
          itens.map((cliente, i) => (
            <li
              key={cliente.id}
              id={`${base}-opcao-${i}`}
              role="option"
              aria-selected={i === indice}
              className={`list-group-item list-group-item-action${i === indice ? ' active' : ''}`}
              // onMouseDown: seleciona antes do `blur` do campo fechar a lista.
              onMouseDown={(e) => {
                e.preventDefault()
                selecionar(cliente)
              }}
            >
              <div>{cliente.nome}</div>
              <small>{formatarDocumento(cliente.documento)}</small>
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
                onClick={() => busca.refetch()}
              >
                Tentar novamente
              </Button>
            </>
          ) : buscando ? (
            'Buscando…'
          ) : (
            'Nenhum cliente encontrado.'
          )}
        </div>
      )}
    </div>
  )
}

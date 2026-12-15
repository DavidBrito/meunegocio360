import { useEffect, useRef, useState } from 'react'
import Badge from 'react-bootstrap/Badge'
import Button from 'react-bootstrap/Button'
import Col from 'react-bootstrap/Col'
import Form from 'react-bootstrap/Form'
import Row from 'react-bootstrap/Row'
import { Controller, useFieldArray, useWatch } from 'react-hook-form'
import {
  formatarBRL,
  centavosParaDecimal,
  mascaraQuantidade,
} from '../../../shared/lib/moeda.js'
import MaskedInput from '../../../shared/ui/MaskedInput.jsx'
import MoedaInput from '../../../shared/ui/MoedaInput.jsx'
import { ItemCatalogoSelect } from '../../catalogo'
import { calcularTotais, linhaDoCatalogo, MAX_ITENS } from '../schemas.js'

const ROTULO_TIPO = { PRODUTO: 'Produto', SERVICO: 'Serviço' }

/**
 * Itens da venda (RF-FE-007): uma linha por item, em grade (cartão no celular, sem rolagem
 * horizontal da página). O total de cada linha e o da venda são DERIVADOS dos valores do formulário
 * a cada render, com inteiros (`BigInt`), nunca `float` (RNF-FE-28); o servidor é a fonte da verdade
 * depois de salvar. Cada campo tem rótulo visível e nome acessível único ("Quantidade de {item}").
 */
export default function ItensVendaTabela({ control, errors }) {
  const { fields, append, remove } = useFieldArray({ control, name: 'itens' })
  const itens = useWatch({ control, name: 'itens' })
  const totais = calcularTotais(itens)

  // O seletor é remontado a cada item adicionado (volta vazio) e recebe o foco de novo.
  const [rodada, setRodada] = useState(0)
  const [adicionado, setAdicionado] = useState('')
  const area = useRef(null)
  const devolverFoco = useRef(false)
  useEffect(() => {
    if (!devolverFoco.current) return
    devolverFoco.current = false
    area.current?.querySelector('input')?.focus()
  }, [rodada])

  function adicionar(item) {
    if (!item) return
    append(linhaDoCatalogo(item))
    setAdicionado(`Item adicionado: ${item.nome}.`)
    devolverFoco.current = true
    setRodada((atual) => atual + 1)
  }

  const cheio = fields.length >= MAX_ITENS

  return (
    <fieldset className="mb-4">
      <legend className="h5">Itens</legend>

      <div ref={area} className="mb-3">
        <ItemCatalogoSelect
          key={rodada}
          id="venda-item-select"
          label="Adicionar item"
          value={null}
          onChange={adicionar}
          disabled={cheio}
        />
        {cheio && (
          <Form.Text className="text-danger">
            Uma venda aceita no máximo {MAX_ITENS} itens.
          </Form.Text>
        )}
      </div>
      <div role="status" className="visually-hidden">
        {adicionado}
      </div>

      {fields.length === 0 ? (
        <p className="text-body-secondary">
          Nenhum item adicionado. Busque um produto ou serviço acima.
        </p>
      ) : (
        <ul className="list-unstyled d-grid gap-3 mb-3">
          {fields.map((campo, i) => {
            const erros = errors?.itens?.[i]
            const total = totais.linhas[i]
            return (
              <li key={campo.id} className="border rounded p-3">
                <Row className="g-3 align-items-start">
                  <Col xs={12} md={4}>
                    <div className="fw-semibold text-break">{campo.nome}</div>
                    <div className="small text-body-secondary">
                      {campo.codigo ? `${campo.codigo} · ` : ''}
                      <Badge bg="light" text="dark" className="border">
                        {ROTULO_TIPO[campo.tipo] ?? campo.tipo}
                      </Badge>
                    </div>
                    {erros?.itemCatalogoId && (
                      <div className="invalid-feedback d-block">
                        {erros.itemCatalogoId.message}
                      </div>
                    )}
                  </Col>
                  <Col xs={6} md={2}>
                    <Form.Label htmlFor={`venda-item-${i}-quantidade`}>
                      Quantidade
                      <span className="visually-hidden"> de {campo.nome}</span>
                    </Form.Label>
                    <Controller
                      name={`itens.${i}.quantidade`}
                      control={control}
                      render={({
                        field: { ref, value, onChange, onBlur, name },
                      }) => (
                        <MaskedInput
                          id={`venda-item-${i}-quantidade`}
                          mascara={mascaraQuantidade}
                          inputRef={ref}
                          value={value}
                          onChange={onChange}
                          onBlur={onBlur}
                          name={name}
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          aria-required="true"
                          isInvalid={Boolean(erros?.quantidade)}
                          aria-invalid={erros?.quantidade ? 'true' : 'false'}
                          aria-describedby={
                            erros?.quantidade
                              ? `venda-item-${i}-quantidade-erro`
                              : undefined
                          }
                        />
                      )}
                    />
                    {erros?.quantidade && (
                      <Form.Control.Feedback
                        type="invalid"
                        id={`venda-item-${i}-quantidade-erro`}
                      >
                        {erros.quantidade.message}
                      </Form.Control.Feedback>
                    )}
                  </Col>
                  <Col xs={6} md={2}>
                    <Form.Label htmlFor={`venda-item-${i}-preco`}>
                      Preço unitário (R$)
                      <span className="visually-hidden"> de {campo.nome}</span>
                    </Form.Label>
                    <Controller
                      name={`itens.${i}.preco`}
                      control={control}
                      render={({
                        field: { ref, value, onChange, onBlur, name },
                      }) => (
                        <MoedaInput
                          id={`venda-item-${i}-preco`}
                          inputRef={ref}
                          value={value}
                          onChange={onChange}
                          onBlur={onBlur}
                          name={name}
                          aria-required="true"
                          isInvalid={Boolean(erros?.preco)}
                          aria-invalid={erros?.preco ? 'true' : 'false'}
                          aria-describedby={
                            erros?.preco
                              ? `venda-item-${i}-preco-erro`
                              : undefined
                          }
                        />
                      )}
                    />
                    {erros?.preco && (
                      <Form.Control.Feedback
                        type="invalid"
                        id={`venda-item-${i}-preco-erro`}
                      >
                        {erros.preco.message}
                      </Form.Control.Feedback>
                    )}
                  </Col>
                  <Col xs={6} md={2}>
                    <div className="form-label">
                      Total (R$)
                      <span className="visually-hidden"> de {campo.nome}</span>
                    </div>
                    <div className="py-2 fw-semibold">
                      {total === null
                        ? '—'
                        : formatarBRL(centavosParaDecimal(total))}
                    </div>
                  </Col>
                  <Col xs={6} md={2} className="text-md-end">
                    <Button
                      variant="outline-danger"
                      onClick={() => remove(i)}
                      className="mt-md-4"
                    >
                      Remover
                      <span className="visually-hidden"> {campo.nome}</span>
                    </Button>
                  </Col>
                </Row>
              </li>
            )
          })}
        </ul>
      )}

      <div
        className="d-flex justify-content-end fs-5 fw-semibold"
        aria-live="polite"
        aria-atomic="true"
      >
        Total da venda: {formatarBRL(centavosParaDecimal(totais.total))}
      </div>
      {(errors?.itens?.root?.message ?? errors?.itens?.message) && (
        <div className="invalid-feedback d-block">
          {errors.itens.root?.message ?? errors.itens.message}
        </div>
      )}
    </fieldset>
  )
}

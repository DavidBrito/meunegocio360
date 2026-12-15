import { colagemDecimal, mascaraMoeda } from '../lib/moeda.js'
import MaskedInput from './MaskedInput.jsx'

/**
 * Campo de moeda pt-BR para uso com `Controller` do React Hook Form (RF-FE-005, RF-FE-007): o valor
 * guardado é o texto mascarado ("1.234,50"); preço colado no formato da API ("89.90") é decimal,
 * não milhar. Quem usa converte com `paraDecimal` ao enviar (RNF-FE-28).
 */
export default function MoedaInput({ onChange, ...props }) {
  return (
    <MaskedInput
      {...props}
      mascara={mascaraMoeda}
      onChange={onChange}
      onPaste={(evento) => {
        const decimal = colagemDecimal(evento.clipboardData.getData('text'))
        if (decimal === null) return
        evento.preventDefault()
        onChange(mascaraMoeda(decimal))
      }}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder="0,00"
    />
  )
}

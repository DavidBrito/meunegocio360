import { mascaraDocumento, TIPOS_PESSOA } from '../lib/documentos.js'
import MaskedInput from './MaskedInput.jsx'

/** Campo de CPF/CNPJ: a máscara segue o tipo de pessoa (física = CPF, jurídica = CNPJ). */
export default function DocumentoInput({ tipo, ...props }) {
  const juridica = tipo === TIPOS_PESSOA.JURIDICA
  return (
    <MaskedInput
      {...props}
      mascara={(valor) => mascaraDocumento(tipo, valor)}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder={juridica ? '00.000.000/0000-00' : '000.000.000-00'}
    />
  )
}

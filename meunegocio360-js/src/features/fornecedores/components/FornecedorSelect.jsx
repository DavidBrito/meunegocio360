import PessoaSelect from '../../../shared/cadastro/PessoaSelect.jsx'
import { FORNECEDOR } from '../config.js'

/** Seletor de fornecedor para qualquer tela (RF-FE-004); `onChange` recebe `{ id, nome, documento }`. */
export default function FornecedorSelect(props) {
  return <PessoaSelect config={FORNECEDOR} {...props} />
}

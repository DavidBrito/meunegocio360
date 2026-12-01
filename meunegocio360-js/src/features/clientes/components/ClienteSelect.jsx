import PessoaSelect from '../../../shared/cadastro/PessoaSelect.jsx'
import { CLIENTE } from '../config.js'

/** Seletor de cliente para qualquer tela (RF-FE-003); `onChange` recebe `{ id, nome, documento }`. */
export default function ClienteSelect(props) {
  return <PessoaSelect config={CLIENTE} {...props} />
}

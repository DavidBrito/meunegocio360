import PessoaFormPage from '../../../shared/cadastro/PessoaFormPage.jsx'
import { AcessoNegadoPage } from '../../auth'
import { CLIENTE } from '../config.js'

/** `/clientes/novo` e `/clientes/:id` (RF-FE-003): formulário compartilhado de `shared/cadastro`. */
export default function ClienteFormPage() {
  return <PessoaFormPage config={CLIENTE} acessoNegado={<AcessoNegadoPage />} />
}

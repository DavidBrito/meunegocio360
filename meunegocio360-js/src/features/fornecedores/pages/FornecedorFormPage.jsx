import PessoaFormPage from '../../../shared/cadastro/PessoaFormPage.jsx'
import { AcessoNegadoPage } from '../../auth'
import { FORNECEDOR } from '../config.js'

/** `/fornecedores/novo` e `/fornecedores/:id` (RF-FE-004): formulário compartilhado. */
export default function FornecedorFormPage() {
  return (
    <PessoaFormPage config={FORNECEDOR} acessoNegado={<AcessoNegadoPage />} />
  )
}

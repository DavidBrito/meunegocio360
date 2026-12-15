import PessoasListaPage from '../../../shared/cadastro/PessoasListaPage.jsx'
import { AcessoNegadoPage } from '../../auth'
import { FORNECEDOR } from '../config.js'

/** `/fornecedores` (RF-FE-004): a tela é a lista compartilhada de `shared/cadastro`. */
export default function FornecedoresPage() {
  return (
    <PessoasListaPage config={FORNECEDOR} acessoNegado={<AcessoNegadoPage />} />
  )
}

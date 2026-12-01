import PessoasListaPage from '../../../shared/cadastro/PessoasListaPage.jsx'
import { AcessoNegadoPage } from '../../auth'
import { CLIENTE } from '../config.js'

/** `/clientes` (RF-FE-003): a tela é a lista compartilhada de `shared/cadastro`. */
export default function ClientesPage() {
  return (
    <PessoasListaPage config={CLIENTE} acessoNegado={<AcessoNegadoPage />} />
  )
}

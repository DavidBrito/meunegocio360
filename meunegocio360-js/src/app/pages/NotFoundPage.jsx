import { Link } from 'react-router'
import PageShell from '../../shared/ui/PageShell.jsx'

export default function NotFoundPage() {
  return (
    <PageShell className="align-items-center justify-content-center text-center">
      <title>Página não encontrada — MeuNegócio360</title>
      <h1>Página não encontrada</h1>
      <p>O endereço acessado não existe.</p>
      <Link to="/">Ir para a página inicial</Link>
    </PageShell>
  )
}

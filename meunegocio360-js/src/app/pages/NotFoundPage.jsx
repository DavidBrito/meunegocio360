import Container from 'react-bootstrap/Container'
import { Link } from 'react-router'
import PageShell from '../../shared/ui/PageShell.jsx'

export default function NotFoundPage() {
  return (
    <PageShell className="justify-content-center">
      <title>Página não encontrada — MeuNegócio360</title>
      <Container className="text-center py-4">
        <h1>Página não encontrada</h1>
        <p>O endereço acessado não existe.</p>
        <Link to="/">Ir para a página inicial</Link>
      </Container>
    </PageShell>
  )
}

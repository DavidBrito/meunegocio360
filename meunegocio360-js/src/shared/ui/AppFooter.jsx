import Button from 'react-bootstrap/Button'
import Container from 'react-bootstrap/Container'

/** Id do link da marca na barra (alvo do foco após "Voltar ao topo"). */
const ID_LINK_MARCA = 'link-marca'

function voltarAoTopo() {
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduzir ? 'auto' : 'smooth' })
  // Sem barra (login e 404) não há link da marca: o foco vai ao `main`.
  const destino =
    document.getElementById(ID_LINK_MARCA) ?? document.querySelector('main')
  destino?.focus({ preventScroll: true })
}

/**
 * Rodapé estático (RF-FE-006): sem requisições, sem dados da API e sem recursos de terceiros
 * (RNF-025). Não importa nada de `features/` (RNF-FE-01).
 */
export default function AppFooter() {
  return (
    <footer className="bg-footer text-body-secondary py-3 mt-auto">
      <Container className="d-flex flex-column flex-md-row align-items-center justify-content-md-between gap-2 text-center text-md-start">
        <div>
          <strong>MeuNegocio360</strong>
          <div>Gestão simples para o seu negócio.</div>
        </div>
        <div className="d-flex flex-column flex-md-row align-items-center gap-2 gap-md-3">
          <span>© {new Date().getFullYear()} MeuNegocio360</span>
          <Button variant="outline-dark" onClick={voltarAoTopo}>
            Voltar ao topo
          </Button>
        </div>
      </Container>
    </footer>
  )
}

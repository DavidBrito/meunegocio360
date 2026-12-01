import AppFooter from './AppFooter.jsx'

/**
 * Página fora do AppLayout (login, 404) com rodapé no fim da janela (*sticky footer*, RF-FE-006):
 * o `main` ocupa o espaço restante e centraliza o conteúdo.
 */
export default function PageShell({ children, className = '' }) {
  return (
    <div className="d-flex flex-column min-vh-100">
      <main
        tabIndex={-1}
        className={`flex-grow-1 d-flex flex-column ${className}`}
      >
        {children}
      </main>
      <AppFooter />
    </div>
  )
}

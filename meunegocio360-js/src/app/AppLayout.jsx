import { Suspense, useEffect, useRef, useState } from 'react'
import Button from 'react-bootstrap/Button'
import Container from 'react-bootstrap/Container'
import Dropdown from 'react-bootstrap/Dropdown'
import Nav from 'react-bootstrap/Nav'
import Navbar from 'react-bootstrap/Navbar'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import logoBranca from '../assets/logo-branca.png'
import { useAuth } from '../features/auth'
import { useEmpresa } from '../features/empresa'
import { ROTULOS_PERFIL } from '../shared/lib/perfis.js'
import AppFooter from '../shared/ui/AppFooter.jsx'
import PageLoading from '../shared/ui/PageLoading.jsx'
import { itensDeNavegacao } from './navigation.js'

const ID_CONTEUDO = 'conteudo-principal'

/** Lupa apenas visual da barra móvel (SVG inline: sem pacote de ícones, RNF-015). */
function IconeLupa() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001q.044.06.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1 1 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0" />
    </svg>
  )
}

/**
 * Layout das rotas protegidas (RF-FE-006, que refina o RF-FE-002): barra de navegação com menu
 * por perfil e menu da conta, `main` único e rodapé no fim da janela. Cores da paleta (RNF-FE
 * 2.1/2.2): fundo Laranja, texto/links/ícones Pretos.
 *
 * Tela larga (>= lg): [marca] [itens] ...... [empresa] [Menu da conta ▾]
 * Tela estreita:      [☰]  [      marca centralizada      ]  [🔍 só visual]
 *                     e o painel abre abaixo (itens, empresa, usuário, perfil e Sair).
 */
export default function AppLayout() {
  const { usuario, sair } = useAuth()
  const { estado, empresa } = useEmpresa()
  const { pathname } = useLocation()
  const [aberto, setAberto] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const [rotaAtual, setRotaAtual] = useState(pathname)
  const navRef = useRef(null)
  const toggleRef = useRef(null)
  const conteudoRef = useRef(null)
  const rotaAnterior = useRef(pathname)

  // Mudança de rota fecha o painel (ajuste de estado durante a renderização, sem efeito).
  if (rotaAtual !== pathname) {
    setRotaAtual(pathname)
    setAberto(false)
  }

  // Foco e rolagem só quando o CAMINHO muda (não na primeira carga nem na query string, RNF-FE-27).
  useEffect(() => {
    if (rotaAnterior.current === pathname) return
    rotaAnterior.current = pathname
    conteudoRef.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [pathname])

  // Painel recolhido: Esc fecha e devolve o foco ao hambúrguer; toque fora fecha.
  useEffect(() => {
    if (!aberto) return undefined
    const aoPressionar = (evento) => {
      if (evento.key !== 'Escape') return
      setAberto(false)
      toggleRef.current?.focus()
    }
    const aoTocarFora = (evento) => {
      if (!navRef.current?.contains(evento.target)) setAberto(false)
    }
    document.addEventListener('keydown', aoPressionar)
    document.addEventListener('pointerdown', aoTocarFora)
    return () => {
      document.removeEventListener('keydown', aoPressionar)
      document.removeEventListener('pointerdown', aoTocarFora)
    }
  }, [aberto])

  // Ao ampliar para >= lg (992 px) o painel não fica com estado "aberto" preso.
  useEffect(() => {
    const consulta = window.matchMedia('(min-width: 992px)')
    const aoMudar = (evento) => {
      if (evento.matches) setAberto(false)
    }
    consulta.addEventListener('change', aoMudar)
    return () => consulta.removeEventListener('change', aoMudar)
  }, [])

  const fechar = () => setAberto(false)
  const aoSair = async () => {
    if (saindo) return
    setSaindo(true)
    await sair()
  }
  const irAoConteudo = (evento) => {
    evento.preventDefault()
    conteudoRef.current?.focus()
  }

  const nomeEmpresa = empresa
    ? empresa.nomeFantasia || empresa.razaoSocial
    : 'Empresa não cadastrada'
  const rotuloPerfil = ROTULOS_PERFIL[usuario.perfil]
  const itens = itensDeNavegacao(usuario.perfil, estado === 'ativa')
  // Usuário, perfil e empresa: rótulo em negrito com o valor logo abaixo (menu da conta e painel
  // móvel). O rótulo herda a cor Preta: no painel o fundo é Laranja e o Cinza não atinge 4,5:1.
  const dadosDaConta = (
    <div className="mb-3">
      {[
        ['Usuário:', usuario.nome],
        ['Perfil:', rotuloPerfil],
        ['Empresa:', nomeEmpresa],
      ].map(([rotulo, valor], i, itens) => (
        <div
          key={rotulo}
          className={`text-break${i < itens.length - 1 ? ' mb-2' : ''}`}
        >
          <span className="d-block fw-semibold">{rotulo}</span>
          {valor}
        </div>
      ))}
    </div>
  )
  const botaoSair = (
    <Button
      variant="outline-dark"
      className="w-100"
      onClick={aoSair}
      disabled={saindo}
    >
      {saindo ? 'Saindo...' : 'Sair'}
    </Button>
  )

  return (
    <div className="d-flex flex-column min-vh-100">
      <a
        href={`#${ID_CONTEUDO}`}
        onClick={irAoConteudo}
        className="visually-hidden-focusable position-absolute top-0 start-0 z-3 p-2 bg-body"
      >
        Ir para o conteúdo principal
      </a>
      <header>
        <Navbar
          ref={navRef}
          expand="lg"
          expanded={aberto}
          onToggle={setAberto}
          className="bg-primary"
          aria-label="Navegação principal"
        >
          <Container>
            <Navbar.Toggle
              ref={toggleRef}
              aria-controls="menu-principal"
              aria-expanded={aberto}
              label={aberto ? 'Fechar menu' : 'Abrir menu'}
              className="navbar-botao-icone order-1 order-lg-0"
            />
            <Navbar.Brand
              as={Link}
              to="/"
              id="link-marca"
              aria-label="MeuNegocio360 — início"
              onClick={fechar}
              className="order-2 order-lg-0 mx-auto mx-lg-0 me-lg-4 py-0"
            >
              <img
                src={logoBranca}
                alt=""
                width="198"
                height="40"
                className="d-block img-fluid"
              />
            </Navbar.Brand>
            {/* Apenas visual: não existe busca global (RF-FE-006); sem foco nem leitura. */}
            <span
              className="navbar-botao-icone order-3 d-lg-none"
              aria-hidden="true"
            >
              <IconeLupa />
            </span>
            <Navbar.Collapse id="menu-principal" className="order-4 order-lg-1">
              {itens.length > 0 && (
                <Nav as="ul">
                  {itens.map((item) => (
                    <li key={item.to} className="nav-item">
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        onClick={fechar}
                        className={({ isActive }) =>
                          `nav-link${isActive ? ' active fw-bold' : ''}`
                        }
                      >
                        {item.rotulo}
                      </NavLink>
                    </li>
                  ))}
                </Nav>
              )}
              {/* Tela larga: empresa e menu da conta */}
              <div className="d-none d-lg-flex align-items-center gap-3 ms-lg-auto">
                <span
                  className="navbar-empresa text-truncate fw-semibold"
                  title={nomeEmpresa}
                >
                  {nomeEmpresa}
                </span>
                <Dropdown align="end">
                  <Dropdown.Toggle
                    variant="outline-dark"
                    aria-label={`Menu da conta de ${usuario.nome}`}
                  >
                    {usuario.nome.split(' ')[0]}
                  </Dropdown.Toggle>
                  <Dropdown.Menu className="menu-conta p-3">
                    {dadosDaConta}
                    {botaoSair}
                  </Dropdown.Menu>
                </Dropdown>
              </div>
              {/* Tela estreita: bloco da conta dentro do painel, sem Dropdown aninhado */}
              <div className="d-lg-none pb-2">
                <hr className="my-2" />
                {dadosDaConta}
                {botaoSair}
              </div>
            </Navbar.Collapse>
          </Container>
        </Navbar>
      </header>
      <main
        id={ID_CONTEUDO}
        ref={conteudoRef}
        tabIndex={-1}
        className="flex-grow-1"
      >
        <Container className="py-4">
          <Suspense fallback={<PageLoading compacto />}>
            <Outlet />
          </Suspense>
        </Container>
      </main>
      <AppFooter />
    </div>
  )
}

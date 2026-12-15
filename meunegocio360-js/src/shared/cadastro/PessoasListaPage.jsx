import Button from 'react-bootstrap/Button'
import { Link, useLocation } from 'react-router'
import { useUrlFilters } from '../lib/useUrlFilters.js'
import ListToolbar from '../ui/ListToolbar.jsx'
import { AvisoAcao, ModaisAcao } from './AcoesRegistro.jsx'
import ListaConteudo from './ListaConteudo.jsx'
import PessoasLista from './PessoasLista.jsx'
import { useAcoesRegistro } from './useAcoesRegistro.js'

/**
 * Lista de clientes ou fornecedores (`config.rota`): busca, filtro de situação e paginação na
 * URL (RNF-FE-27, RNF-062). `acessoNegado` é a página de acesso negado (vive em `features/auth`,
 * e `shared/` não importa de `features/`).
 */
export default function PessoasListaPage({ config, acessoNegado }) {
  const { rota, singular, plural, Plural } = config
  const location = useLocation()
  const { filtros, atualizar, limpar } = useUrlFilters()
  const consulta = config.hooks.useBusca({
    q: filtros.q,
    situacao: filtros.situacao,
    pagina: filtros.pagina,
  })
  const registros = consulta.data?.content ?? []
  const acoes = useAcoesRegistro(config, {
    mensagemInicial: location.state?.mensagem,
    // Excluiu o último item de uma página que não é a primeira: volta uma página.
    aoExcluido: () => {
      if (registros.length === 1 && filtros.pagina > 1)
        atualizar({ pagina: filtros.pagina - 1 }, { substituir: true })
    },
  })

  if (acoes.negado || consulta.error?.code === 'ACCESS_DENIED')
    return acessoNegado

  const comFiltro = filtros.q !== '' || filtros.situacao !== 'ATIVO'

  return (
    <>
      <title>{Plural} — MeuNegócio360</title>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h2 mb-0">{Plural}</h1>
        <Button as={Link} to={`${rota}/novo`} variant="primary">
          Novo {singular}
        </Button>
      </div>

      <AvisoAcao acoes={acoes} />

      <ListToolbar
        q={filtros.q}
        situacao={filtros.situacao}
        aoBuscar={(q) => atualizar({ q }, { substituir: true })}
        aoMudarSituacao={(valor) => atualizar({ situacao: valor })}
      />

      <ListaConteudo
        consulta={consulta}
        pagina={filtros.pagina}
        aoMudarPagina={(pagina) => atualizar({ pagina })}
        aoIrParaPrimeira={() => atualizar({ pagina: 1 }, { substituir: true })}
        comFiltro={comFiltro}
        aoLimpar={limpar}
        textos={{
          erro: `Não foi possível carregar os ${plural}.`,
          vazioComFiltro: `Nenhum ${singular} encontrado para a busca.`,
          vazioSemFiltro: `Nenhum ${singular} cadastrado. Cadastre o primeiro ${singular}.`,
        }}
        acaoVazia={
          <Button as={Link} to={`${rota}/novo`} variant="primary">
            Novo {singular}
          </Button>
        }
      >
        {(lista) => (
          <PessoasLista
            config={config}
            registros={lista}
            aoInativar={acoes.pedirInativacao}
            aoReativar={(registro) => acoes.alterarSituacao(registro, true)}
            aoExcluir={acoes.pedirExclusao}
            desabilitado={acoes.ocupado}
          />
        )}
      </ListaConteudo>

      <ModaisAcao config={config} acoes={acoes} />
    </>
  )
}

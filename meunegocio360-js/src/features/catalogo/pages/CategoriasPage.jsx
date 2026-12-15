import { useState } from 'react'
import Button from 'react-bootstrap/Button'
import { Link } from 'react-router'
import PessoaAcoes from '../../../shared/cadastro/PessoaAcoes.jsx'
import {
  AvisoAcao,
  ModaisAcao,
} from '../../../shared/cadastro/AcoesRegistro.jsx'
import ListaConteudo from '../../../shared/cadastro/ListaConteudo.jsx'
import { useAcoesRegistro } from '../../../shared/cadastro/useAcoesRegistro.js'
import { useUrlFilters } from '../../../shared/lib/useUrlFilters.js'
import ListToolbar from '../../../shared/ui/ListToolbar.jsx'
import StatusBadge from '../../../shared/ui/StatusBadge.jsx'
import { AcessoNegadoPage } from '../../auth'
import CategoriaModal from '../components/CategoriaModal.jsx'
import { CATEGORIA, ITEM } from '../config.js'

/**
 * `/catalogo/categorias` (RF-FE-005): gestão mínima de categorias. Lista com busca e situação;
 * **Nova categoria** e **Renomear** em modal; inativar, reativar e excluir (`CATEGORY_IN_USE`
 * mostra a mensagem de negócio com **Inativar categoria**).
 */
export default function CategoriasPage() {
  const { filtros, atualizar, limpar } = useUrlFilters()
  const consulta = CATEGORIA.hooks.useBusca({
    q: filtros.q,
    situacao: filtros.situacao,
    pagina: filtros.pagina,
  })
  const registros = consulta.data?.content ?? []
  const acoes = useAcoesRegistro(CATEGORIA, {
    aoExcluido: () => {
      if (registros.length === 1 && filtros.pagina > 1)
        atualizar({ pagina: filtros.pagina - 1 }, { substituir: true })
    },
  })
  // `false` = fechado; `null` = criando; objeto = renomeando.
  const [modal, setModal] = useState(false)
  const [negado, setNegado] = useState(false)

  if (negado || acoes.negado || consulta.error?.code === 'ACCESS_DENIED')
    return <AcessoNegadoPage />

  const comFiltro = filtros.q !== '' || filtros.situacao !== 'ATIVO'
  const abrirNova = () => setModal(null)

  return (
    <>
      <title>Categorias — MeuNegócio360</title>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h2 mb-0">Categorias</h1>
        <div className="d-flex flex-wrap gap-2">
          <Button as={Link} to={ITEM.rota} variant="outline-dark">
            Voltar ao catálogo
          </Button>
          <Button variant="primary" onClick={abrirNova}>
            Nova categoria
          </Button>
        </div>
      </div>

      <AvisoAcao acoes={acoes} />

      <ListToolbar
        q={filtros.q}
        situacao={filtros.situacao}
        rotuloBusca="Buscar por nome"
        maxLengthBusca={80}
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
          erro: 'Não foi possível carregar as categorias.',
          vazioComFiltro: 'Nenhuma categoria encontrada para a busca.',
          vazioSemFiltro:
            'Nenhuma categoria cadastrada. Cadastre a primeira categoria.',
        }}
        acaoVazia={
          <Button variant="primary" onClick={abrirNova}>
            Nova categoria
          </Button>
        }
      >
        {(lista) => (
          <ul className="list-group mb-3">
            {lista.map((categoria) => (
              <li
                key={categoria.id}
                className="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2"
              >
                <div className="d-flex align-items-center gap-2">
                  <span className="fw-semibold text-break">
                    {categoria.nome}
                  </span>
                  <StatusBadge ativo={categoria.ativo} />
                </div>
                <PessoaAcoes
                  config={CATEGORIA}
                  registro={categoria}
                  aoEditar={setModal}
                  rotuloEditar="Renomear"
                  aoInativar={acoes.pedirInativacao}
                  aoReativar={(c) => acoes.alterarSituacao(c, true)}
                  aoExcluir={acoes.pedirExclusao}
                  desabilitado={acoes.ocupado}
                />
              </li>
            ))}
          </ul>
        )}
      </ListaConteudo>

      <ModaisAcao config={CATEGORIA} acoes={acoes} />

      {modal !== false && (
        <CategoriaModal
          key={modal?.id ?? 'nova'}
          categoria={modal}
          aoFechar={() => setModal(false)}
          aoSalvar={(mensagem) => {
            setModal(false)
            acoes.avisarSucesso(mensagem)
          }}
          aoNegar={() => setNegado(true)}
        />
      )}
    </>
  )
}

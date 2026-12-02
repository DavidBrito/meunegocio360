import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import { Link, useLocation } from 'react-router'
import { useUrlFilters } from '../lib/useUrlFilters.js'
import ConfirmModal from '../ui/ConfirmModal.jsx'
import ErrorAlert from '../ui/ErrorAlert.jsx'
import ListToolbar from '../ui/ListToolbar.jsx'
import PageLoading from '../ui/PageLoading.jsx'
import Paginacao from '../ui/Paginacao.jsx'
import PessoasLista from './PessoasLista.jsx'

/**
 * Lista de clientes ou fornecedores (`config.rota`): busca, filtro de situação e paginação na
 * URL (RNF-FE-27, RNF-062). `acessoNegado` é a página de acesso negado (vive em `features/auth`,
 * e `shared/` não importa de `features/`).
 */
export default function PessoasListaPage({ config, acessoNegado }) {
  const { rota, singular, plural, Singular, Plural, codigos, msgHistorico } =
    config
  const { CHAVE, useBusca, useAlterarSituacao, useExcluir } = config.hooks
  const location = useLocation()
  const queryClient = useQueryClient()
  const { filtros, atualizar, limpar } = useUrlFilters()
  const consulta = useBusca({
    q: filtros.q,
    situacao: filtros.situacao,
    pagina: filtros.pagina,
  })
  const situacao = useAlterarSituacao()
  const exclusao = useExcluir()

  const [aviso, setAviso] = useState(
    location.state?.mensagem
      ? { tipo: 'sucesso', texto: location.state.mensagem }
      : null,
  )
  const [inativando, setInativando] = useState(null)
  const [excluindo, setExcluindo] = useState(null)
  const [erroExcluir, setErroExcluir] = useState(null)
  const [negado, setNegado] = useState(false)

  if (negado || consulta.error?.code === 'ACCESS_DENIED') return acessoNegado

  const dados = consulta.data
  const registros = dados?.content ?? []
  const comFiltro = filtros.q !== '' || filtros.situacao !== 'ATIVO'
  const ocupado = situacao.isPending || exclusao.isPending

  const sucesso = (texto) => setAviso({ tipo: 'sucesso', texto })
  const falha = (texto, extra = {}) =>
    setAviso({ tipo: 'erro', texto, ...extra })

  function tratarErroGeral(erro, repetir = null) {
    if (erro.code === 'ACCESS_DENIED') setNegado(true)
    else if (erro.code === 'COMPANY_NOT_ACTIVE')
      falha('Cadastre ou ative a empresa para continuar.', { empresa: true })
    else if (erro.code === codigos.naoEncontrado) {
      falha(`Este ${singular} não existe mais.`)
      queryClient.invalidateQueries({ queryKey: CHAVE })
    } else if (erro.code === 'VERSION_CONFLICT') {
      falha(
        `Este ${singular} foi alterado por outra pessoa. A lista foi atualizada.`,
      )
      queryClient.invalidateQueries({ queryKey: CHAVE })
    } else
      falha(
        'Não foi possível concluir a ação agora. Tente novamente.',
        repetir
          ? { acao: { rotulo: 'Tentar novamente', aoClicar: repetir } }
          : {},
      )
  }

  async function alterarSituacao(registro, ativo) {
    setAviso(null)
    try {
      await situacao.mutateAsync({
        id: registro.id,
        ativo,
        versao: registro.versao,
      })
      sucesso(ativo ? `${Singular} reativado.` : `${Singular} inativado.`)
    } catch (erro) {
      tratarErroGeral(erro, () => alterarSituacao(registro, ativo))
    } finally {
      setInativando(null)
    }
  }

  async function confirmarExclusao() {
    setErroExcluir(null)
    try {
      await exclusao.mutateAsync(excluindo.id)
      setExcluindo(null)
      sucesso(`${Singular} excluído.`)
      // Excluiu o último item de uma página que não é a primeira: volta uma página.
      if (registros.length === 1 && filtros.pagina > 1)
        atualizar({ pagina: filtros.pagina - 1 }, { substituir: true })
    } catch (erro) {
      if (erro.code === codigos.historico) {
        setErroExcluir(msgHistorico) // erro de negócio claro, nunca genérico (RNF-097)
      } else if (
        erro.code === codigos.naoEncontrado ||
        erro.code === 'COMPANY_NOT_ACTIVE'
      ) {
        setExcluindo(null)
        tratarErroGeral(erro)
      } else if (erro.code === 'ACCESS_DENIED') {
        setNegado(true)
      } else {
        setErroExcluir('Não foi possível excluir agora. Tente novamente.')
      }
    }
  }

  async function inativarDoModal() {
    const registro = excluindo
    setExcluindo(null)
    setErroExcluir(null)
    await alterarSituacao(registro, false)
  }

  return (
    <>
      <title>{Plural} — MeuNegócio360</title>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h2 mb-0">{Plural}</h1>
        <Button as={Link} to={`${rota}/novo`} variant="primary">
          Novo {singular}
        </Button>
      </div>

      {aviso?.tipo === 'sucesso' && (
        <Alert
          variant="success"
          role="status"
          dismissible
          onClose={() => setAviso(null)}
        >
          {aviso.texto}
        </Alert>
      )}
      {aviso?.tipo === 'erro' && (
        <ErrorAlert className="mb-3" acao={aviso.acao}>
          {aviso.texto}{' '}
          {aviso.empresa && <Link to="/empresa">Ir para a empresa</Link>}
        </ErrorAlert>
      )}

      <ListToolbar
        q={filtros.q}
        situacao={filtros.situacao}
        aoBuscar={(q) => atualizar({ q }, { substituir: true })}
        aoMudarSituacao={(valor) => atualizar({ situacao: valor })}
      />

      <div aria-busy={consulta.isFetching}>
        {consulta.isPending ? (
          <PageLoading compacto />
        ) : consulta.isError && !dados ? (
          <ErrorAlert
            acao={{
              rotulo: 'Tentar novamente',
              aoClicar: () => consulta.refetch(),
            }}
          >
            Não foi possível carregar os {plural}.
          </ErrorAlert>
        ) : registros.length === 0 ? (
          <div className="text-center py-5" role="status">
            {filtros.pagina > 1 && dados.totalElements > 0 ? (
              <>
                <p>Esta página não existe.</p>
                <Button
                  variant="outline-dark"
                  onClick={() => atualizar({ pagina: 1 }, { substituir: true })}
                >
                  Ir para a primeira página
                </Button>
              </>
            ) : comFiltro ? (
              <>
                <p>Nenhum {singular} encontrado para a busca.</p>
                <Button variant="outline-dark" onClick={limpar}>
                  Limpar filtros
                </Button>
              </>
            ) : (
              <>
                <p>
                  Nenhum {singular} cadastrado. Cadastre o primeiro {singular}.
                </p>
                <Button as={Link} to={`${rota}/novo`} variant="primary">
                  Novo {singular}
                </Button>
              </>
            )}
          </div>
        ) : (
          <>
            {consulta.isFetching && (
              <p role="status" className="text-body-secondary small">
                Atualizando…
              </p>
            )}
            <PessoasLista
              config={config}
              registros={registros}
              aoInativar={setInativando}
              aoReativar={(registro) => alterarSituacao(registro, true)}
              aoExcluir={(registro) => {
                setErroExcluir(null)
                setExcluindo(registro)
              }}
              desabilitado={ocupado}
            />
            <Paginacao
              pagina={filtros.pagina}
              totalPaginas={dados.totalPages}
              aoMudar={(pagina) => atualizar({ pagina })}
            />
          </>
        )}
      </div>

      <ConfirmModal
        aberto={inativando !== null}
        titulo={`Inativar o ${singular}?`}
        rotuloConfirmar="Inativar"
        carregando={situacao.isPending}
        aoConfirmar={() => alterarSituacao(inativando, false)}
        aoCancelar={() => setInativando(null)}
      >
        Inativar o {singular} <strong>{inativando?.nome}</strong>? Ele deixará
        de aparecer nas seleções, mas o histórico é mantido e você pode
        reativá-lo.
      </ConfirmModal>

      <ConfirmModal
        aberto={excluindo !== null}
        titulo={`Excluir o ${singular}?`}
        rotuloConfirmar="Excluir"
        carregando={exclusao.isPending}
        erro={erroExcluir}
        acaoAlternativa={
          erroExcluir === msgHistorico
            ? { rotulo: `Inativar ${singular}`, aoClicar: inativarDoModal }
            : null
        }
        aoConfirmar={confirmarExclusao}
        aoCancelar={() => {
          setExcluindo(null)
          setErroExcluir(null)
        }}
      >
        Excluir o {singular} <strong>{excluindo?.nome}</strong>? Esta ação não
        pode ser desfeita.
      </ConfirmModal>
    </>
  )
}

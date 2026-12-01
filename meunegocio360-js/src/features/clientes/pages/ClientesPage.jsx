import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import { Link, useLocation } from 'react-router'
import { useUrlFilters } from '../../../shared/lib/useUrlFilters.js'
import ConfirmModal from '../../../shared/ui/ConfirmModal.jsx'
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx'
import ListToolbar from '../../../shared/ui/ListToolbar.jsx'
import PageLoading from '../../../shared/ui/PageLoading.jsx'
import Paginacao from '../../../shared/ui/Paginacao.jsx'
import { AcessoNegadoPage } from '../../auth'
import ClientesLista from '../components/ClientesLista.jsx'
import { CHAVE_CLIENTES, useBuscaClientes } from '../hooks/useBuscaClientes.js'
import {
  useAlterarSituacaoCliente,
  useExcluirCliente,
} from '../hooks/useClientesMutations.js'

const MSG_HISTORICO =
  'Este cliente possui vendas ou ordens de serviço vinculadas e não pode ser excluído. Você pode inativá-lo.'

/** `/clientes`: busca, filtro de situação e paginação na URL (RNF-FE-27, RNF-062). */
export default function ClientesPage() {
  const location = useLocation()
  const queryClient = useQueryClient()
  const { filtros, atualizar, limpar } = useUrlFilters()
  const consulta = useBuscaClientes({
    q: filtros.q,
    situacao: filtros.situacao,
    pagina: filtros.pagina,
  })
  const situacao = useAlterarSituacaoCliente()
  const exclusao = useExcluirCliente()

  const [aviso, setAviso] = useState(
    location.state?.mensagem
      ? { tipo: 'sucesso', texto: location.state.mensagem }
      : null,
  )
  const [inativando, setInativando] = useState(null)
  const [excluindo, setExcluindo] = useState(null)
  const [erroExcluir, setErroExcluir] = useState(null)
  const [negado, setNegado] = useState(false)

  if (negado || consulta.error?.code === 'ACCESS_DENIED')
    return <AcessoNegadoPage />

  const dados = consulta.data
  const clientes = dados?.content ?? []
  const comFiltro = filtros.q !== '' || filtros.situacao !== 'ATIVO'
  const ocupado = situacao.isPending || exclusao.isPending

  const sucesso = (texto) => setAviso({ tipo: 'sucesso', texto })
  const falha = (texto, extra = {}) =>
    setAviso({ tipo: 'erro', texto, ...extra })

  function tratarErroGeral(erro, repetir = null) {
    if (erro.code === 'ACCESS_DENIED') setNegado(true)
    else if (erro.code === 'COMPANY_NOT_ACTIVE')
      falha('Cadastre ou ative a empresa para continuar.', { empresa: true })
    else if (erro.code === 'CUSTOMER_NOT_FOUND') {
      falha('Este cliente não existe mais.')
      queryClient.invalidateQueries({ queryKey: CHAVE_CLIENTES })
    } else if (erro.code === 'VERSION_CONFLICT') {
      falha(
        'Este cliente foi alterado por outra pessoa. A lista foi atualizada.',
      )
      queryClient.invalidateQueries({ queryKey: CHAVE_CLIENTES })
    } else
      falha(
        'Não foi possível concluir a ação agora. Tente novamente.',
        repetir
          ? { acao: { rotulo: 'Tentar novamente', aoClicar: repetir } }
          : {},
      )
  }

  async function alterarSituacao(cliente, ativo) {
    setAviso(null)
    try {
      await situacao.mutateAsync({
        id: cliente.id,
        ativo,
        versao: cliente.versao,
      })
      sucesso(ativo ? 'Cliente reativado.' : 'Cliente inativado.')
    } catch (erro) {
      tratarErroGeral(erro, () => alterarSituacao(cliente, ativo))
    } finally {
      setInativando(null)
    }
  }

  async function confirmarExclusao() {
    setErroExcluir(null)
    try {
      await exclusao.mutateAsync(excluindo.id)
      setExcluindo(null)
      sucesso('Cliente excluído.')
      // Excluiu o último item de uma página que não é a primeira: volta uma página.
      if (clientes.length === 1 && filtros.pagina > 1)
        atualizar({ pagina: filtros.pagina - 1 }, { substituir: true })
    } catch (erro) {
      if (erro.code === 'CUSTOMER_HAS_HISTORY') {
        setErroExcluir(MSG_HISTORICO) // erro de negócio claro, nunca genérico (RNF-097)
      } else if (
        erro.code === 'CUSTOMER_NOT_FOUND' ||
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
    const cliente = excluindo
    setExcluindo(null)
    setErroExcluir(null)
    await alterarSituacao(cliente, false)
  }

  return (
    <>
      <title>Clientes — MeuNegócio360</title>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h2 mb-0">Clientes</h1>
        <Button as={Link} to="/clientes/novo" variant="primary">
          Novo cliente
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
            Não foi possível carregar os clientes.
          </ErrorAlert>
        ) : clientes.length === 0 ? (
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
                <p>Nenhum cliente encontrado para a busca.</p>
                <Button variant="outline-dark" onClick={limpar}>
                  Limpar filtros
                </Button>
              </>
            ) : (
              <>
                <p>Nenhum cliente cadastrado. Cadastre o primeiro cliente.</p>
                <Button as={Link} to="/clientes/novo" variant="primary">
                  Novo cliente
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
            <ClientesLista
              clientes={clientes}
              aoInativar={setInativando}
              aoReativar={(cliente) => alterarSituacao(cliente, true)}
              aoExcluir={(cliente) => {
                setErroExcluir(null)
                setExcluindo(cliente)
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
        titulo="Inativar o cliente?"
        rotuloConfirmar="Inativar"
        carregando={situacao.isPending}
        aoConfirmar={() => alterarSituacao(inativando, false)}
        aoCancelar={() => setInativando(null)}
      >
        Inativar o cliente <strong>{inativando?.nome}</strong>? Ele deixará de
        aparecer nas seleções, mas o histórico é mantido e você pode reativá-lo.
      </ConfirmModal>

      <ConfirmModal
        aberto={excluindo !== null}
        titulo="Excluir o cliente?"
        rotuloConfirmar="Excluir"
        carregando={exclusao.isPending}
        erro={erroExcluir}
        acaoAlternativa={
          erroExcluir === MSG_HISTORICO
            ? { rotulo: 'Inativar cliente', aoClicar: inativarDoModal }
            : null
        }
        aoConfirmar={confirmarExclusao}
        aoCancelar={() => {
          setExcluindo(null)
          setErroExcluir(null)
        }}
      >
        Excluir o cliente <strong>{excluindo?.nome}</strong>? Esta ação não pode
        ser desfeita.
      </ConfirmModal>
    </>
  )
}

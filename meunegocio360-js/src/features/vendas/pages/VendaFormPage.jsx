import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx'
import PageLoading from '../../../shared/ui/PageLoading.jsx'
import { AcessoNegadoPage } from '../../auth'
import VendaDetalhe from '../components/VendaDetalhe.jsx'
import VendaForm from '../components/VendaForm.jsx'
import { useVenda } from '../hooks.js'
import { STATUS_VENDA } from '../mensagens.js'

/**
 * `/vendas/nova` (rascunho novo) e `/vendas/:id`: rascunho = formulário de edição; confirmada ou
 * cancelada = detalhe somente leitura (RF-FE-007).
 */
export default function VendaFormPage() {
  const { id } = useParams()
  const location = useLocation()
  const consulta = useVenda(id)
  const [negado, setNegado] = useState(false)
  const mensagemInicial = location.state?.mensagem ?? ''

  if (negado || consulta.error?.code === 'ACCESS_DENIED')
    return <AcessoNegadoPage />

  if (!id)
    return (
      <>
        <title>Nova venda — MeuNegócio360</title>
        <h1 className="h2">Nova venda</h1>
        <VendaForm key="nova" aoNegar={() => setNegado(true)} />
      </>
    )

  if (consulta.isPending) return <PageLoading compacto />

  // Só sem dados: se um refetch em segundo plano falhar, a tela (e o que foi digitado) fica.
  if (consulta.isError && !consulta.data) {
    const naoExiste =
      consulta.error.code === 'SALE_NOT_FOUND' ||
      consulta.error.code === 'VALIDATION_ERROR'
    return naoExiste ? (
      <>
        <title>Venda não encontrada — MeuNegócio360</title>
        <h1 className="h2">Venda não encontrada</h1>
        <p>Esta venda não existe na empresa ativa.</p>
        <Link to="/vendas">Voltar para a lista de vendas</Link>
      </>
    ) : (
      <ErrorAlert
        acao={{
          rotulo: 'Tentar novamente',
          aoClicar: () => consulta.refetch(),
        }}
      >
        Não foi possível carregar a venda.
      </ErrorAlert>
    )
  }

  const venda = consulta.data
  const aoRecarregar = async () => (await consulta.refetch()).data

  if (venda.status !== STATUS_VENDA.RASCUNHO)
    return (
      <VendaDetalhe
        key={venda.id}
        venda={venda}
        mensagemInicial={mensagemInicial}
        aoRecarregar={aoRecarregar}
        aoNegar={() => setNegado(true)}
      />
    )

  return (
    <>
      <title>Editar venda — MeuNegócio360</title>
      <h1 className="h2">Venda em rascunho</h1>
      <VendaForm
        key={venda.id}
        venda={venda}
        mensagemInicial={mensagemInicial}
        aoRecarregar={aoRecarregar}
        aoNegar={() => setNegado(true)}
      />
    </>
  )
}

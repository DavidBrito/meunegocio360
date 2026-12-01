import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import PageLoading from '../../../shared/ui/PageLoading.jsx'
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx'
import { AcessoNegadoPage } from '../../auth'
import { obterCliente } from '../api/clientesApi.js'
import ClienteForm from '../components/ClienteForm.jsx'
import { CHAVE_CLIENTES } from '../hooks/useBuscaClientes.js'

/** `/clientes/novo` (cadastro) e `/clientes/:id` (edição). */
export default function ClienteFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const edicao = Boolean(id)
  const [negado, setNegado] = useState(false)
  const consulta = useQuery({
    queryKey: [...CHAVE_CLIENTES, 'detalhe', id],
    queryFn: () => obterCliente(id),
    enabled: edicao,
  })

  if (negado || consulta.error?.code === 'ACCESS_DENIED')
    return <AcessoNegadoPage />

  if (edicao && consulta.isPending) return <PageLoading compacto />

  // Só sem dados: se um refetch em segundo plano falhar, o formulário (e o que foi digitado) fica.
  if (edicao && consulta.isError && !consulta.data) {
    const naoExiste =
      consulta.error.code === 'CUSTOMER_NOT_FOUND' ||
      consulta.error.code === 'VALIDATION_ERROR'
    return naoExiste ? (
      <>
        <title>Cliente não encontrado — MeuNegócio360</title>
        <h1 className="h2">Cliente não encontrado</h1>
        <p>Este cliente não existe na empresa ativa.</p>
        <Link to="/clientes">Voltar para a lista de clientes</Link>
      </>
    ) : (
      <ErrorAlert
        acao={{
          rotulo: 'Tentar novamente',
          aoClicar: () => consulta.refetch(),
        }}
      >
        Não foi possível carregar o cliente.
      </ErrorAlert>
    )
  }

  const mensagem = edicao
    ? 'Cliente atualizado com sucesso.'
    : 'Cliente cadastrado com sucesso.'

  return (
    <>
      <title>
        {edicao ? 'Editar cliente' : 'Novo cliente'} — MeuNegócio360
      </title>
      <h1 className="h2">{edicao ? 'Editar cliente' : 'Novo cliente'}</h1>
      <ClienteForm
        cliente={edicao ? consulta.data : null}
        aoSalvar={() => navigate('/clientes', { state: { mensagem } })}
        aoRecarregar={async () => (await consulta.refetch()).data}
        aoNegar={() => setNegado(true)}
      />
    </>
  )
}

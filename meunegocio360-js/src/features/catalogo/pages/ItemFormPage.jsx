import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx'
import PageLoading from '../../../shared/ui/PageLoading.jsx'
import { AcessoNegadoPage } from '../../auth'
import ItemForm from '../components/ItemForm.jsx'
import { ITEM } from '../config.js'

/** `/catalogo/novo` (cadastro) e `/catalogo/:id` (edição) de produto ou serviço. */
export default function ItemFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const edicao = Boolean(id)
  const [negado, setNegado] = useState(false)
  const consulta = useQuery({
    queryKey: [...ITEM.hooks.CHAVE, 'detalhe', id],
    queryFn: () => ITEM.api.obter(id),
    enabled: edicao,
  })

  if (negado || consulta.error?.code === 'ACCESS_DENIED')
    return <AcessoNegadoPage />

  if (edicao && consulta.isPending) return <PageLoading compacto />

  // Só sem dados: se um refetch em segundo plano falhar, o formulário (e o que foi digitado) fica.
  if (edicao && consulta.isError && !consulta.data) {
    const naoExiste =
      consulta.error.code === ITEM.codigos.naoEncontrado ||
      consulta.error.code === 'VALIDATION_ERROR'
    return naoExiste ? (
      <>
        <title>Item não encontrado — MeuNegócio360</title>
        <h1 className="h2">Item não encontrado</h1>
        <p>Este item não existe na empresa ativa.</p>
        <Link to={ITEM.rota}>Voltar para o catálogo</Link>
      </>
    ) : (
      <ErrorAlert
        acao={{
          rotulo: 'Tentar novamente',
          aoClicar: () => consulta.refetch(),
        }}
      >
        Não foi possível carregar o item.
      </ErrorAlert>
    )
  }

  const mensagem = edicao
    ? 'Item atualizado com sucesso.'
    : 'Item cadastrado com sucesso.'
  const titulo = edicao ? 'Editar item' : 'Novo item'

  return (
    <>
      <title>{titulo} — MeuNegócio360</title>
      <h1 className="h2">{titulo}</h1>
      <ItemForm
        item={edicao ? consulta.data : null}
        aoSalvar={() => navigate(ITEM.rota, { state: { mensagem } })}
        aoRecarregar={async () => (await consulta.refetch()).data}
        aoNegar={() => setNegado(true)}
      />
    </>
  )
}

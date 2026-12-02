import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import ErrorAlert from '../ui/ErrorAlert.jsx'
import PageLoading from '../ui/PageLoading.jsx'
import PessoaForm from './PessoaForm.jsx'

/**
 * `<rota>/novo` (cadastro) e `<rota>/:id` (edição) de cliente ou fornecedor. `acessoNegado` é a
 * página de acesso negado (vive em `features/auth`, e `shared/` não importa de `features/`).
 */
export default function PessoaFormPage({ config, acessoNegado }) {
  const { rota, singular, plural, Singular, codigos, api, hooks } = config
  const { id } = useParams()
  const navigate = useNavigate()
  const edicao = Boolean(id)
  const [negado, setNegado] = useState(false)
  const consulta = useQuery({
    queryKey: [...hooks.CHAVE, 'detalhe', id],
    queryFn: () => api.obter(id),
    enabled: edicao,
  })

  if (negado || consulta.error?.code === 'ACCESS_DENIED') return acessoNegado

  if (edicao && consulta.isPending) return <PageLoading compacto />

  // Só sem dados: se um refetch em segundo plano falhar, o formulário (e o que foi digitado) fica.
  if (edicao && consulta.isError && !consulta.data) {
    const naoExiste =
      consulta.error.code === codigos.naoEncontrado ||
      consulta.error.code === 'VALIDATION_ERROR'
    return naoExiste ? (
      <>
        <title>{Singular} não encontrado — MeuNegócio360</title>
        <h1 className="h2">{Singular} não encontrado</h1>
        <p>Este {singular} não existe na empresa ativa.</p>
        <Link to={rota}>Voltar para a lista de {plural}</Link>
      </>
    ) : (
      <ErrorAlert
        acao={{
          rotulo: 'Tentar novamente',
          aoClicar: () => consulta.refetch(),
        }}
      >
        Não foi possível carregar o {singular}.
      </ErrorAlert>
    )
  }

  const mensagem = edicao
    ? `${Singular} atualizado com sucesso.`
    : `${Singular} cadastrado com sucesso.`
  const titulo = `${edicao ? 'Editar' : 'Novo'} ${singular}`

  return (
    <>
      <title>{titulo} — MeuNegócio360</title>
      <h1 className="h2">{titulo}</h1>
      <PessoaForm
        config={config}
        registro={edicao ? consulta.data : null}
        aoSalvar={() => navigate(rota, { state: { mensagem } })}
        aoRecarregar={async () => (await consulta.refetch()).data}
        aoNegar={() => setNegado(true)}
      />
    </>
  )
}

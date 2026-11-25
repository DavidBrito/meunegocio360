import { request } from '../../../shared/lib/http'

/** Lista paginada. `pagina` é 1-based (a API é 0-based). `signal` cancela buscas antigas. */
export function listarClientes({ q, situacao, pagina, tamanho = 20, signal }) {
  const params = new URLSearchParams({
    page: String(pagina - 1),
    size: String(tamanho),
    situacao,
  })
  if (q) params.set('q', q)
  return request(`/clientes?${params}`, { signal })
}

export const obterCliente = (id) => request(`/clientes/${id}`)

export const cadastrarCliente = (dados) =>
  request('/clientes', { method: 'POST', body: dados })

export const atualizarCliente = ({ id, ...dados }) =>
  request(`/clientes/${id}`, { method: 'PUT', body: dados })

export const alterarSituacaoCliente = ({ id, ativo, versao }) =>
  request(`/clientes/${id}/situacao`, {
    method: 'PATCH',
    body: { ativo, versao },
  })

export const excluirCliente = (id) =>
  request(`/clientes/${id}`, { method: 'DELETE' })

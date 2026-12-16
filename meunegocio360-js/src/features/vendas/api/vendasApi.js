import { request } from '../../../shared/lib/http'

/**
 * API de vendas (RF-BE-007), em `/api/v1/vendas`. `pagina` é 1-based (a API é 0-based). Nenhum
 * total é enviado: o servidor calcula (RN-04).
 */
export const vendasApi = {
  listar({ q, status, clienteId, de, ate, pagina, tamanho = 20, signal }) {
    const params = new URLSearchParams({
      page: String(pagina - 1),
      size: String(tamanho),
      status,
    })
    for (const [chave, valor] of Object.entries({ q, clienteId, de, ate }))
      if (valor) params.set(chave, valor)
    return request(`/vendas?${params}`, { signal })
  },
  obter: (id) => request(`/vendas/${id}`),
  criar: (dados) => request('/vendas', { method: 'POST', body: dados }),
  atualizar: ({ id, ...dados }) =>
    request(`/vendas/${id}`, { method: 'PUT', body: dados }),
  excluir: (id) => request(`/vendas/${id}`, { method: 'DELETE' }),
  confirmar: ({ id, ...dados }) =>
    request(`/vendas/${id}/confirmacao`, { method: 'POST', body: dados }),
  cancelar: ({ id, ...dados }) =>
    request(`/vendas/${id}/cancelamento`, { method: 'POST', body: dados }),
}

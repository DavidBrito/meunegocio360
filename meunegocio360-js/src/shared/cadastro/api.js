import { request } from '../lib/http'

/**
 * API de um cadastro de pessoa com documento (clientes, fornecedores): mesmo contrato em
 * `/api/v1/<recurso>` (RF-BE-003/004). `pagina` é 1-based (a API é 0-based); `signal` cancela
 * buscas antigas.
 */
export function criarApiCadastro(recurso) {
  return {
    listar({ q, situacao, pagina, tamanho = 20, signal }) {
      const params = new URLSearchParams({
        page: String(pagina - 1),
        size: String(tamanho),
        situacao,
      })
      if (q) params.set('q', q)
      return request(`/${recurso}?${params}`, { signal })
    },
    obter: (id) => request(`/${recurso}/${id}`),
    cadastrar: (dados) =>
      request(`/${recurso}`, { method: 'POST', body: dados }),
    atualizar: ({ id, ...dados }) =>
      request(`/${recurso}/${id}`, { method: 'PUT', body: dados }),
    alterarSituacao: ({ id, ativo, versao }) =>
      request(`/${recurso}/${id}/situacao`, {
        method: 'PATCH',
        body: { ativo, versao },
      }),
    excluir: (id) => request(`/${recurso}/${id}`, { method: 'DELETE' }),
  }
}

import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { termos } from './termos.js'

/**
 * Ações de uma lista de cadastro (RF-FE-003/004/005): aviso de sucesso ou erro, inativar,
 * reativar e excluir, com os erros de negócio por `code` (`config.codigos`). Usado pelas listas de
 * clientes, fornecedores, itens do catálogo e categorias. `aoExcluido` roda depois de excluir
 * (ex.: voltar uma página quando o último item da página sumiu); `mensagemInicial` é o aviso de
 * sucesso vindo do formulário (`location.state`).
 */
export function useAcoesRegistro(
  config,
  { aoExcluido, mensagemInicial = null } = {},
) {
  const { singular, Singular, codigos, msgHistorico } = config
  const { CHAVE, useAlterarSituacao, useExcluir } = config.hooks
  const t = termos(config)
  const queryClient = useQueryClient()
  const situacao = useAlterarSituacao()
  const exclusao = useExcluir()

  const [aviso, setAviso] = useState(
    mensagemInicial ? { tipo: 'sucesso', texto: mensagemInicial } : null,
  )
  const [inativando, setInativando] = useState(null)
  const [excluindo, setExcluindo] = useState(null)
  const [erroExcluir, setErroExcluir] = useState(null)
  const [negado, setNegado] = useState(false)

  const sucesso = (texto) => setAviso({ tipo: 'sucesso', texto })
  const falha = (texto, extra = {}) =>
    setAviso({ tipo: 'erro', texto, ...extra })

  function tratarErroGeral(erro, repetir = null) {
    if (erro.code === 'ACCESS_DENIED') setNegado(true)
    else if (erro.code === 'COMPANY_NOT_ACTIVE')
      falha('Cadastre ou ative a empresa para continuar.', { empresa: true })
    else if (erro.code === codigos.naoEncontrado) {
      falha(`${t.este} ${singular} não existe mais.`)
      queryClient.invalidateQueries({ queryKey: CHAVE })
    } else if (erro.code === 'VERSION_CONFLICT') {
      falha(
        `${t.este} ${singular} foi ${t.alterado} por outra pessoa. A lista foi atualizada.`,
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
      sucesso(
        ativo ? `${Singular} ${t.reativado}.` : `${Singular} ${t.inativado}.`,
      )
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
      sucesso(`${Singular} ${t.excluido}.`)
      aoExcluido?.()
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

  return {
    aviso,
    avisarSucesso: sucesso,
    limparAviso: () => setAviso(null),
    negado,
    ocupado: situacao.isPending || exclusao.isPending,
    carregandoSituacao: situacao.isPending,
    carregandoExclusao: exclusao.isPending,
    inativando,
    pedirInativacao: setInativando,
    cancelarInativacao: () => setInativando(null),
    excluindo,
    erroExcluir,
    pedirExclusao: (registro) => {
      setErroExcluir(null)
      setExcluindo(registro)
    },
    cancelarExclusao: () => {
      setExcluindo(null)
      setErroExcluir(null)
    },
    alterarSituacao,
    confirmarExclusao,
    inativarDoModal,
  }
}

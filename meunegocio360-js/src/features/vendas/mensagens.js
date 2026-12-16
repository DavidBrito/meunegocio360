// Mensagens de negócio por `code` (RNF-FE-14, RNF-FE-29), nunca pelo texto do servidor.

export const STATUS_VENDA = Object.freeze({
  RASCUNHO: 'RASCUNHO',
  CONFIRMADA: 'CONFIRMADA',
  CANCELADA: 'CANCELADA',
})

export const ROTULOS_STATUS = Object.freeze({
  [STATUS_VENDA.RASCUNHO]: 'Rascunho',
  [STATUS_VENDA.CONFIRMADA]: 'Confirmada',
  [STATUS_VENDA.CANCELADA]: 'Cancelada',
})

export const MSG_SEM_ITENS = 'Adicione ao menos um item para confirmar a venda.'
export const MSG_CLIENTE_INVALIDO = 'Selecione um cliente ativo.'
export const MSG_ITEM_INVALIDO =
  'Este item está inativo ou não existe mais. Remova-o ou escolha outro.'
export const MSG_PARCELA_PEQUENA =
  'O total é pequeno demais para esse número de parcelas. Reduza as parcelas.'
export const MSG_CONTA_PAGA =
  'Esta venda possui contas a receber já pagas e não pode ser cancelada. O financeiro precisa estornar os pagamentos antes.'

/** Alertas de negócio (`code` -> texto) exibidos como mensagem da tela. */
export const MENSAGENS_ALERTA = Object.freeze({
  SALE_WITHOUT_ITEMS: MSG_SEM_ITENS,
  SALE_TOTAL_ZERO:
    'O total da venda precisa ser maior que zero para gerar a cobrança.',
  SALE_TOTAL_LIMIT_EXCEEDED:
    'O total do item ou da venda excede o limite permitido.',
  SALE_NOT_FOUND: 'Esta venda não existe mais.',
})

export const MSG_MUDOU_DE_SITUACAO =
  'Esta venda mudou de situação e a operação não é mais possível.'
export const MSG_CONFLITO =
  'Esta venda foi alterada por outra pessoa. Recarregue para ver a versão atual; o que você digitou continua aqui até você escolher.'
export const MSG_EMPRESA =
  'Não há empresa ativa. Cadastre ou ative a empresa para registrar vendas.'
export const MSG_REDE =
  'Não foi possível concluir agora. Verifique sua conexão e tente novamente. O que você digitou foi mantido.'
export const MSG_FALHA =
  'Não foi possível concluir a operação agora. Tente novamente em instantes. O que você digitou foi mantido.'
export const MSG_GENERICA =
  'Não foi possível salvar a venda. Revise os campos e tente novamente.'

/** Falha de rede ou *timeout* (sem resposta do servidor): a única que fala de conexão. */
export const ehFalhaDeRede = (falha) =>
  falha.code === 'NETWORK_ERROR' || falha.code === 'TIMEOUT'
export const mensagemDeFalha = (falha) =>
  ehFalhaDeRede(falha) ? MSG_REDE : MSG_FALHA

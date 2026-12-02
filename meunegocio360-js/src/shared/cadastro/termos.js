/**
 * Formas de gênero dos textos de um cadastro (`config.genero`: 'm' padrão, ou 'f'): "o cliente /
 * a categoria", "inativado / inativada" etc. Os textos de clientes e fornecedores ficam idênticos.
 */
export function termos(config) {
  const f = config.genero === 'f'
  const o = f ? 'a' : 'o'
  return {
    art: o,
    este: f ? 'Esta' : 'Este',
    ele: f ? 'Ela' : 'Ele',
    reativa: f ? 'reativá-la' : 'reativá-lo',
    inativado: `inativad${o}`,
    reativado: `reativad${o}`,
    excluido: `excluíd${o}`,
    alterado: `alterad${o}`,
  }
}

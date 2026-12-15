import { formatarDocumento } from '../lib/documentos.js'
import ComboboxBusca from '../ui/ComboboxBusca.jsx'

const paraValor = ({ id, nome, documento }) => ({ id, nome, documento })

const renderOpcao = (registro) => (
  <>
    <div>{registro.nome}</div>
    <small>{formatarDocumento(registro.documento)}</small>
  </>
)

/**
 * Seletor de cliente ou fornecedor para qualquer tela (RF-FE-003/004): busca por nome ou
 * documento, somente registros ATIVOS (`size=10`), com a MESMA busca da lista (`useBusca`).
 * `onChange` recebe `{ id, nome, documento }` (ou `null` ao limpar o texto).
 */
export default function PessoaSelect({
  config,
  label = config.Singular,
  ...props
}) {
  const useBusca = (termo, habilitado) =>
    config.hooks.useBusca({
      q: termo,
      situacao: 'ATIVO',
      pagina: 1,
      tamanho: 10,
      habilitado,
    })
  return (
    <ComboboxBusca
      {...props}
      prefixo={`${config.chave}-select`}
      label={label}
      useBusca={useBusca}
      paraValor={paraValor}
      renderOpcao={renderOpcao}
      textos={{
        dica: 'Digite ao menos 2 caracteres do nome ou do documento.',
        singular: config.singular,
        plural: config.plural,
      }}
    />
  )
}

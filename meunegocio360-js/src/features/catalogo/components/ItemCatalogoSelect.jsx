import { formatarBRL } from '../../../shared/lib/moeda.js'
import ComboboxBusca from '../../../shared/ui/ComboboxBusca.jsx'
import { ITEM } from '../config.js'
import { ROTULOS_TIPO } from '../tipos.js'

const paraValor = ({ id, nome, codigo, tipo, preco }) => ({
  id,
  nome,
  codigo,
  tipo,
  preco,
})

const renderOpcao = (item) => (
  <>
    <div>{item.nome}</div>
    <small>
      {item.codigo ? `${item.codigo} · ` : ''}
      {ROTULOS_TIPO[item.tipo]} · {formatarBRL(item.preco)}
    </small>
  </>
)

/**
 * Seletor de item do catálogo para qualquer tela (RF-FE-005): busca por nome ou código, somente
 * itens ATIVOS (`size=10`), com a MESMA busca da lista. `tipo` (`PRODUTO` ou `SERVICO`), se
 * informado, é repassado à API: telas de controle de estoque DEVEM usar `tipo="PRODUTO"` para que
 * um serviço nunca seja oferecido. `onChange` recebe `{ id, nome, codigo, tipo, preco }` (ou
 * `null` ao limpar o texto).
 */
export default function ItemCatalogoSelect({
  tipo = '',
  label = 'Item',
  ...props
}) {
  const useBusca = (termo, habilitado) =>
    ITEM.hooks.useBusca({
      q: termo,
      situacao: 'ATIVO',
      pagina: 1,
      tamanho: 10,
      filtros: { tipo },
      habilitado,
    })
  return (
    <ComboboxBusca
      {...props}
      prefixo="item-select"
      label={label}
      useBusca={useBusca}
      paraValor={paraValor}
      renderOpcao={renderOpcao}
      textos={{
        dica: 'Digite ao menos 2 caracteres do nome ou do código.',
        singular: 'item',
        plural: 'itens',
      }}
    />
  )
}

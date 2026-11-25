import { useEffect, useState } from 'react'

/** Valor "atrasado": só muda depois de `atrasoMs` sem novas alterações (RNF-FE-27: 400 ms). */
export function useDebouncedValue(valor, atrasoMs = 400) {
  const [atrasado, setAtrasado] = useState(valor)
  useEffect(() => {
    const id = setTimeout(() => setAtrasado(valor), atrasoMs)
    return () => clearTimeout(id)
  }, [valor, atrasoMs])
  return atrasado
}

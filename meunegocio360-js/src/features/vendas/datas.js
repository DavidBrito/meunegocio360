// Datas de negócio (AAAA-MM-DD, sem hora) e instantes (ISO 8601 UTC) no fuso da empresa
// (RF-FE-007, RNF-033). Nunca `new Date("2026-12-10")`: isso é UTC e mostraria o dia anterior.

/** Hoje no fuso da empresa, como AAAA-MM-DD. */
export function hojeNoFuso(fuso) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: fuso }).format(new Date())
}

/** "2026-12-10" -> "10/12/2026" (só reordena o texto, sem fuso). */
export function formatarData(data) {
  if (!data) return '—'
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

/** Instante UTC ("2026-12-10T14:30:00Z") -> "10/12/2026 11:30" no fuso da empresa. */
export function formatarDataHora(instante, fuso) {
  if (!instante) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: fuso,
    dateStyle: 'short',
    timeStyle: 'short',
  })
    .format(new Date(instante))
    .replace(',', '')
}

/** Dia de um instante UTC, no fuso da empresa: "10/12/2026". */
export function formatarDiaNoFuso(instante, fuso) {
  if (!instante) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: fuso,
    dateStyle: 'short',
  }).format(new Date(instante))
}

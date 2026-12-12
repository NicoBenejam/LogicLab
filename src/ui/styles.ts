export const button = 'rounded border border-slate-600 px-3 py-1 hover:border-sky-400 disabled:opacity-40'
export const field = 'rounded border border-slate-600 bg-slate-800 px-2 py-1'
/** Verde: 1. Gris azulado: 0. Ámbar: desconocido. */
export const color = (v: 0 | 1 | null) => (v === 1 ? '#4ade80' : v === 0 ? '#64748b' : '#f59e0b')

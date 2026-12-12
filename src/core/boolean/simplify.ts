export interface Term { mask: number; value: number; text: string; cells: number[] }

/** Quine–McCluskey con cobertura mínima. cells: 0, 1 o 2 (indiferente). */
export function simplify(n: number, cells: number[]) {
  const all = cells.map((_, i) => i)
  const candidates: Term[] = []
  for (let mask = 0; mask < 2 ** n; mask++) for (let value = 0; value < 2 ** n; value++) {
    if (value & ~mask) continue
    const covered = all.filter((c) => (c & mask) === value)
    if (covered.some((c) => cells[c] === 0)) continue
    const text = [...'ABCD'.slice(0, n)].map((v, k) => {
      const bit = 1 << (n - 1 - k)
      return mask & bit ? v + (value & bit ? '' : "'") : ''
    }).filter(Boolean).join('·')
    candidates.push({ mask, value, text: text || '1', cells: covered })
  }
  const primes = candidates.filter((t) => !candidates.some((o) => o !== t && o.cells.length > t.cells.length && t.cells.every((c) => o.cells.includes(c))))
  let best: Term[] = [], bestCost = Infinity
  const search = (left: number[], chosen: Term[], cost: number) => {
    if (cost >= bestCost) return
    if (!left.length) { best = chosen; bestCost = cost; return }
    for (const p of primes.filter((t) => t.cells.includes(left[0]!)))
      search(left.filter((c) => !p.cells.includes(c)), [...chosen, p], cost + 100 + p.text.replace(/[·']/g, '').length)
  }
  search(all.filter((c) => cells[c] === 1), [], 0)
  return { terms: best, text: best.map((t) => t.text).join(' + ') || '0' }
}

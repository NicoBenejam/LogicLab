import type { Part, Wire } from '../circuit'
import type { ComponentType } from '../components/catalog'

/** Suma de productos (sin simplificar) para una salida. */
export function fromTable(n: number, outputs: number[]) {
  const parts: Part[] = [], wires: Wire[] = [], used: number[] = []
  const add = (type: ComponentType, column: number) => {
    const row = used[column] ?? 0
    used[column] = row + 1
    const p: Part = { id: crypto.randomUUID(), type, x: column * 160, y: row * 100 + (type === 'not' ? 40 : 0) }
    parts.push(p)
    return p.id
  }
  const gate = (type: ComponentType, column: number, ...from: string[]) => {
    const id = add(type, column)
    from.forEach((f, toPin) => wires.push({ id: crypto.randomUUID(), from: f, fromPin: 0, to: id, toPin }))
    return id
  }
  const reduce = (type: 'and' | 'or', ids: string[], column: number): [string, number] =>
    ids.slice(1).reduce<[string, number]>(([acc, col], id) => [gate(type, col, acc, id), col + 1], [ids[0]!, column])
  const vars = Array.from({ length: n }, () => add('switch', 0))
  const negated = vars.map((v) => gate('not', 1, v))
  const terms = outputs.flatMap((o, row) => (o ? [row] : []))
  let result: [string, number]
  if (!terms.length || terms.length === outputs.length) {
    result = [gate(terms.length ? 'or' : 'and', 2, vars[0]!, negated[0]!), 3]
  } else {
    const products = terms.map((row) => reduce('and', vars.map((v, k) => ((row >> (n - 1 - k)) & 1 ? v : negated[k]!)), 2)[0])
    result = reduce('or', products, n + 1)
  }
  gate('led', result[1] + 1, result[0])
  return { parts, wires }
}

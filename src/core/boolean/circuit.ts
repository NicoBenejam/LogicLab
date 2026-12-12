import type { Part, Wire } from '../circuit'
import { inputParts, names, outputParts } from '../analysis/truthTable'
import { arity, type Expr } from './expression'

export function toCircuit(e: Expr) {
  const parts: Part[] = [], wires: Wire[] = [], rows: number[] = []
  const add = (type: Part['type'], col: number) => {
    const row = (rows[col] = (rows[col] ?? 0) + 1)
    const p: Part = { id: crypto.randomUUID(), type, x: col * 160, y: (row - 1) * 100 }
    parts.push(p)
    return p.id
  }
  const vars = Array.from({ length: arity(e) }, () => add('switch', 0))
  const gate = (type: Part['type'], col: number, from: string[]) => {
    const id = add(type, col)
    from.forEach((f, toPin) => wires.push({ id: crypto.randomUUID(), from: f, fromPin: 0, to: id, toPin }))
    return id
  }
  const build = (x: Expr): [string, number] => {
    if (x.op === 'var') return [vars[x.name.charCodeAt(0) - 65]!, 0]
    if (x.op === 'const') {
      const a: Expr = { op: 'var', name: 'A' }
      return build({ op: x.value ? 'or' : 'and', a, b: { op: 'not', a } })
    }
    const kids = (x.op === 'not' ? [x.a] : [x.a, x.b]).map(build)
    const col = 1 + Math.max(...kids.map((k) => k[1]))
    return [gate(x.op, col, kids.map((k) => k[0])), col]
  }
  const [last, col] = build(e)
  gate('led', col + 1, [last])
  return { parts, wires }
}

/** Una expresión por cada LED o indicador. */
export function toExpressions(parts: Part[], wires: Wire[]): string[] {
  const label = names(parts), inputs = new Set(inputParts(parts).map((p) => p.id))
  const walk = (to: string, pin: number, seen: string[]): string => {
    const w = wires.find((x) => x.to === to && x.toPin === pin)
    if (!w) throw new Error('Hay entradas sin conectar.')
    const p = parts.find((x) => x.id === w.from)!
    if (seen.includes(p.id)) throw new Error('El circuito tiene realimentación.')
    if (inputs.has(p.id) && p.type !== 'binary') return label.get(p.id)!
    const arg = (i: number) => walk(p.id, i, [...seen, p.id])
    if (p.type === 'not') return `(${arg(0)})'`
    const symbol = { and: '·', nand: '·', or: ' + ', nor: ' + ', xor: ' ^ ', xnor: ' ^ ' }[p.type as 'and']
    if (!symbol) throw new Error('Solo se convierten interruptores, botones y puertas lógicas.')
    const body = `(${arg(0)}${symbol}${arg(1)})`
    return ['nand', 'nor', 'xnor'].includes(p.type) ? `${body}'` : body
  }
  const sinks = outputParts(parts)
  if (!sinks.length) throw new Error('El circuito no tiene ningún LED.')
  return sinks.map((s) => walk(s.id, 0, []))
}

import type { Part, Wire } from '../circuit'
import { CATALOG } from '../components/catalog'
import { inputs, simulate, type Signal } from '../simulation/engine'

const order = (a: Part, b: Part) => a.y - b.y || a.x - b.x
export const inputParts = (parts: Part[]) => parts.filter((p) => ['switch', 'button', 'binary'].includes(p.type)).sort(order)
export const outputParts = (parts: Part[]) => parts.filter((p) => p.type === 'led' || p.type === 'probe').sort(order)

export function names(parts: Part[]) {
  const result = new Map<string, string>()
  inputParts(parts).forEach((p, i) => result.set(p.id, String.fromCharCode(65 + (i % 26))))
  outputParts(parts).forEach((p, i) => result.set(p.id, `S${i + 1}`))
  return result
}

function hasLoop(wires: Wire[]) {
  const done = new Set<string>(), path = new Set<string>()
  const visit = (id: string): boolean => {
    if (path.has(id)) return true
    if (done.has(id)) return false
    path.add(id)
    const loop = wires.some((w) => w.from === id && visit(w.to))
    path.delete(id); done.add(id)
    return loop
  }
  return wires.some((w) => visit(w.from))
}

export function truthTable(parts: Part[], wires: Wire[]) {
  const sources = inputParts(parts), sinks = outputParts(parts), label = names(parts)
  const vars = sources.flatMap((p) => p.type === 'binary'
    ? [3, 2, 1, 0].map((bit) => ({ id: p.id, bit, name: `${label.get(p.id)}${bit}` }))
    : [{ id: p.id, bit: 0, name: label.get(p.id)! }])
  if (parts.some((p) => p.type === 'clock' || CATALOG[p.type].category === 'Secuenciales') || hasLoop(wires)) return 'Con reloj o realimentación la salida depende del tiempo: no hay tabla de verdad.'
  if (!vars.length || !sinks.length || vars.length > 8) return 'Necesitas de 1 a 8 bits de entrada y al menos un LED o indicador.'
  const rows = Array.from({ length: 2 ** vars.length }, (_, row) => {
    const bits = vars.map((_, k) => (row >> (vars.length - 1 - k)) & 1)
    const values = new Map<string, number>()
    vars.forEach((v, k) => values.set(v.id, (values.get(v.id) ?? 0) | (bits[k]! << v.bit)))
    const { signals } = simulate(parts.map((p) => ({ ...p, value: values.get(p.id) ?? p.value })), wires)
    return { bits, values, outputs: sinks.map((p): Signal => inputs(p, wires, signals)[0]!) }
  })
  return { vars: vars.map((v) => v.name), outputs: sinks.map((p) => label.get(p.id)!), rows }
}

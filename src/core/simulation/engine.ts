import { inputCount, type Part, type Wire } from '../circuit'
import { CATALOG, type ComponentType } from '../components/catalog'

export type Signal = 0 | 1 | null
export type Signals = Map<string, Signal>
export interface Memory { clk: Signal; q: Signal[] }
export const out = (id: string, pin = 0) => `${id}:${pin}`

const not = (a: Signal): Signal => (a === null ? null : a ? 0 : 1)
const and = (i: Signal[]): Signal => (i.includes(0) ? 0 : i.includes(null) ? null : 1)
const or = (i: Signal[]): Signal => (i.includes(1) ? 1 : i.includes(null) ? null : 0)
const xor = (i: Signal[]): Signal => (i.includes(null) ? null : i.filter(Boolean).length % 2 ? 1 : 0)

function evaluate(type: ComponentType, i: Signal[], value: number, memory: Map<string, Memory>, id: string): Signal[] {
  // Devuelve true solo en el flanco de subida.
  const edge = (clk: Signal) => {
    const m = memory.get(id) ?? { clk: null, q: [0, 0, 0, 0] as Signal[] }
    memory.set(id, { ...m, clk })
    return m.clk === 0 && clk === 1
  }
  const q = () => memory.get(id)!.q
  const store = (next: Signal[]) => memory.set(id, { ...memory.get(id)!, q: next })
  const flip = (next: () => Signal, clk: Signal): Signal[] => {
    if (edge(clk)) store([next()])
    return [q()[0]!, not(q()[0]!)]
  }
  switch (type) {
    case 'and': return [and(i)]
    case 'or': return [or(i)]
    case 'not': return [not(i[0]!)]
    case 'nand': return [not(and(i))]
    case 'nor': return [not(or(i))]
    case 'xor': return [xor(i)]
    case 'xnor': return [not(xor(i))]
    case 'binary': return [0, 1, 2, 3].map((k) => ((value >> k) & 1) as Signal)
    case 'switch': case 'button': case 'clock': return [value ? 1 : 0]
    case 'mux': return [or([and([i[0]!, not(i[2]!)]), and([i[1]!, i[2]!])])]
    case 'demux': return [and([i[0]!, not(i[1]!)]), and([i[0]!, i[1]!])]
    case 'decoder': return [0, 1, 2, 3].map((k) => and([k & 1 ? i[0]! : not(i[0]!), k & 2 ? i[1]! : not(i[1]!)]))
    case 'encoder': return [or([i[3]!, and([i[1]!, not(i[2]!)])]), or([i[2]!, i[3]!])]
    case 'adder': return [xor(i), or([and([i[0]!, i[1]!]), and([i[2]!, xor([i[0]!, i[1]!])])])]
    case 'comparator': return [and([i[0]!, not(i[1]!)]), not(xor(i)), and([not(i[0]!), i[1]!])]
    case 'sr': return flip(() => (i[0] === null || i[1] === null || (i[0] && i[1]) ? null : i[0] ? 1 : i[1] ? 0 : q()[0]!), i[2]!)
    case 'd': return flip(() => i[0]!, i[1]!)
    case 'jk': return flip(() => (i[0] === null || i[1] === null ? null : i[0] && i[1] ? not(q()[0]!) : i[0] ? 1 : i[1] ? 0 : q()[0]!), i[2]!)
    case 't': return flip(() => (i[0] === null ? null : i[0] ? not(q()[0]!) : q()[0]!), i[1]!)
    case 'register':
      if (edge(i[4]!)) store(i.slice(0, 4))
      return q()
    case 'counter': {
      const rising = edge(i[0]!)
      const now = q().reduce<number>((a, b, k) => a | ((b ?? 0) << k), 0)
      const next = i[1] === 1 ? 0 : rising ? (now + 1) % 16 : now
      store([0, 1, 2, 3].map((k) => ((next >> k) & 1) as Signal))
      return q()
    }
    default: return []
  }
}

export function inputs(part: Part, wires: Wire[], signals: Signals): Signal[] {
  return Array.from({ length: inputCount(part) }, (_, i) => {
    const w = wires.find((x) => x.to === part.id && x.toPin === i)
    return w ? signals.get(out(w.from, w.fromPin)) ?? null : null
  })
}

/** Propaga por ciclos delta: solo recalcula lo que depende de un cambio. */
export function simulate(parts: Part[], wires: Wire[], previous: Signals = new Map(), state: Map<string, Memory> = new Map()) {
  const memory = new Map(state)
  const signals: Signals = new Map(previous)
  const byId = new Map(parts.map((p) => [p.id, p]))
  const incoming = new Map<string, Wire[]>()
  for (const w of wires) incoming.set(w.to, [...(incoming.get(w.to) ?? []), w])
  const outgoing = new Map<string, string[]>()
  for (const w of wires) {
    const key = out(w.from, w.fromPin)
    const list = outgoing.get(key)
    if (list) list.push(w.to); else outgoing.set(key, [w.to])
  }
  let dirty = new Set(byId.keys())
  for (let cycle = 0; dirty.size && cycle < parts.length * 2 + 20; cycle++) {
    const results = [...dirty].map((id) => {
      const p = byId.get(id)!
      return [id, evaluate(p.type, inputs(p, incoming.get(id) ?? [], signals), p.value ?? 0, memory, id)] as const
    })
    const changed = new Set<string>()
    for (const [id, values] of results) values.forEach((v, pin) => {
      if ((signals.get(out(id, pin)) ?? null) !== v) changed.add(out(id, pin))
      signals.set(out(id, pin), v)
    })
    dirty = new Set([...changed].flatMap((key) => outgoing.get(key) ?? []))
  }
  for (const id of dirty) for (let i = 0; i < CATALOG[byId.get(id)!.type].outputs; i++) signals.set(out(id, i), null)
  return { signals, memory, unstable: dirty.size > 0 }
}

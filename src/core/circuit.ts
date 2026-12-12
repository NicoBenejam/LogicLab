import { CATALOG, type ComponentType } from './components/catalog'

export interface Part { id: string; type: ComponentType; x: number; y: number; value?: number; inputs?: number }
export const inputCount = (p: Pick<Part, 'type' | 'inputs'>) => p.inputs ?? CATALOG[p.type].inputs
/** Siempre de salida (from) a entrada (to). */
export interface Wire { id: string; from: string; fromPin: number; to: string; toPin: number }
export interface Pin { part: string; kind: 'source' | 'target'; index: number }

export function connect(parts: Part[], wires: Wire[], a: Pin, b: Pin): Omit<Wire, 'id'> | string {
  if (a.kind === b.kind) return a.kind === 'source'
    ? 'Cortocircuito: no se pueden unir dos salidas.'
    : 'Conexión incompatible: une una salida con una entrada.'
  const [out, inp] = a.kind === 'source' ? [a, b] : [b, a]
  const has = (p: Pin) => {
    const part = parts.find((x) => x.id === p.part)
    const count = !part ? 0 : p.kind === 'source' ? CATALOG[part.type].outputs : inputCount(part)
    return Number.isInteger(p.index) && p.index >= 0 && p.index < count
  }
  if (!has(out) || !has(inp)) return 'Ese pin no existe.'
  if (wires.some((w) => w.to === inp.part && w.toPin === inp.index)) return 'Esa entrada ya tiene un cable.'
  return { from: out.part, fromPin: out.index, to: inp.part, toPin: inp.index }
}

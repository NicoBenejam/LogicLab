import { connect, type Part, type Wire } from '../core/circuit'
import { isComponentType } from '../core/components/catalog'

export interface Circuit { id: string; name: string; parts: Part[]; wires: Wire[] }
export interface Project { version: 1; id: string; name: string; updatedAt: number; circuits: Circuit[] }

export const newCircuit = (name: string): Circuit => ({ id: crypto.randomUUID(), name, parts: [], wires: [] })
export const newProject = (name: string): Project =>
  ({ version: 1, id: crypto.randomUUID(), name, updatedAt: Date.now(), circuits: [newCircuit('Circuito 1')] })

/** Valida un archivo importado; lanza un error si no es un proyecto correcto. */
export function parseProject(text: string): Project {
  const fail = () => { throw new Error('El archivo no es un proyecto válido de LogicLab.') }
  const p = JSON.parse(text) as Project
  if (p?.version !== 1 || typeof p.name !== 'string' || !Array.isArray(p.circuits) || !p.circuits.length) fail()
  for (const c of p.circuits) {
    if (typeof c.id !== 'string' || typeof c.name !== 'string') fail()
    const ids = new Set<string>()
    for (const x of c.parts) {
      if (typeof x.id !== 'string' || ids.has(x.id) || !isComponentType(x.type) || !Number.isFinite(x.x) || !Number.isFinite(x.y) || (x.value !== undefined && !(Number.isInteger(x.value) && x.value >= 0 && x.value < 16))) fail()
      if (x.inputs !== undefined && !(['and', 'or', 'nand', 'nor', 'xor', 'xnor'].includes(x.type) && Number.isInteger(x.inputs) && x.inputs >= 2 && x.inputs <= 8)) fail()
      ids.add(x.id)
    }
    const done: Wire[] = []
    for (const w of c.wires) {
      const ok = connect(c.parts, done, { part: w.from, kind: 'source', index: w.fromPin }, { part: w.to, kind: 'target', index: w.toPin })
      if (typeof w.id !== 'string' || typeof ok === 'string') fail()
      done.push(w)
    }
  }
  return p
}

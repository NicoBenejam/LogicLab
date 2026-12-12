import { applyEdgeChanges, applyNodeChanges, type Connection, type Edge, type EdgeChange, type Node, type NodeChange, type XYPosition } from '@xyflow/react'
import { create } from 'zustand'
import { connect, type Part, type Pin, type Wire } from '../core/circuit'
import type { ComponentType } from '../core/components/catalog'

export type CircuitNode = Node<{ type: ComponentType; value?: number; inputs?: number }, 'component'>
interface Snapshot { nodes: CircuitNode[]; edges: Edge[] }
interface EditorState extends Snapshot {
  past: Snapshot[]; future: Snapshot[]; clipboard: Snapshot; message: string
  change: (c: NodeChange<CircuitNode>[]) => void; changeEdges: (c: EdgeChange[]) => void
  checkpoint: () => void; load: (parts: Part[], wires: Wire[]) => void
  add: (type: ComponentType, position: XYPosition) => void
  wire: (c: Connection, replacing?: string) => void
  remove: () => void; copy: () => void; paste: () => void; duplicate: () => void
  undo: () => void; redo: () => void; selectAll: () => void
  setValues: (pick: (id: string) => number | undefined) => void
  replace: (parts: Part[], wires: Wire[]) => void
  setInputs: (id: string, count: number) => void
}

const node = (id: string, type: ComponentType, x: number, y: number, selected = false, value?: number, inputs?: number): CircuitNode =>
  ({ id, type: 'component', data: { type, value, inputs }, position: { x, y }, selected })
const edge = (w: Wire): Edge => ({ id: w.id, source: w.from, sourceHandle: `source${w.fromPin}`, target: w.to, targetHandle: `target${w.toPin}` })
const pin = (part: string, handle: string): Pin =>
  ({ part, kind: handle.startsWith('source') ? 'source' : 'target', index: Number(handle.slice(6)) })
export const toParts = (nodes: CircuitNode[]): Part[] =>
  nodes.map((n) => ({ id: n.id, type: n.data.type, x: n.position.x, y: n.position.y, value: n.data.value, inputs: n.data.inputs }))
export const toWires = (edges: Edge[]): Wire[] =>
  edges.map((e) => ({ id: e.id, from: e.source, fromPin: pin('', e.sourceHandle!).index, to: e.target, toPin: pin('', e.targetHandle!).index }))

/** Devuelve el cable normalizado o el motivo por el que no es válido. */
export function check(s: Snapshot, c: Connection | Edge, replacing?: string) {
  return connect(toParts(s.nodes), toWires(s.edges.filter((e) => e.id !== replacing)),
    pin(c.source, c.sourceHandle ?? ''), pin(c.target, c.targetHandle ?? ''))
}

export const useEditor = create<EditorState>()((set, get) => {
  const snap = (): Snapshot => ({ nodes: get().nodes, edges: get().edges })
  const commit = (next: Partial<Snapshot>) =>
    set((s) => ({ ...next, past: [...s.past.slice(-99), snap()], future: [], message: '' }))
  const selection = (): Snapshot => {
    const nodes = get().nodes.filter((n) => n.selected)
    const ids = new Set(nodes.map((n) => n.id))
    return { nodes, edges: get().edges.filter((e) => ids.has(e.source) && ids.has(e.target)) }
  }
  const insert = (source: Snapshot) => {
    if (!source.nodes.length) return
    const ids = new Map(source.nodes.map((n) => [n.id, crypto.randomUUID()]))
    commit({
      nodes: [...get().nodes.map((n) => ({ ...n, selected: false })),
        ...source.nodes.map((n) => node(ids.get(n.id)!, n.data.type, n.position.x + 40, n.position.y + 40, true, n.data.value, n.data.inputs))],
      edges: [...get().edges, ...source.edges.map((e) => ({ ...e, id: crypto.randomUUID(), selected: false, source: ids.get(e.source)!, target: ids.get(e.target)! }))],
    })
  }
  return {
    nodes: [], edges: [], past: [], future: [], clipboard: { nodes: [], edges: [] }, message: '',
    change: (c) => set((s) => ({ nodes: applyNodeChanges(c, s.nodes) })),
    changeEdges: (c) => set((s) => ({ edges: applyEdgeChanges(c, s.edges) })),
    checkpoint: () => commit({}),
    load: (parts, wires) => set({ nodes: parts.map((p) => node(p.id, p.type, p.x, p.y, false, p.value, p.inputs)), edges: wires.map(edge), past: [], future: [], message: '' }),
    setValues: (pick) => set((s) => ({ nodes: s.nodes.map((n) => {
      const value = pick(n.id)
      return value === undefined || !['switch', 'binary'].includes(n.data.type) ? n : { ...n, data: { ...n.data, value } }
    }) })),
    replace: (parts, wires) => commit({ nodes: parts.map((p) => node(p.id, p.type, p.x, p.y, false, p.value, p.inputs)), edges: wires.map(edge) }),
    setInputs: (id, count) => commit({
      nodes: get().nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, inputs: count } } : n)),
      edges: get().edges.filter((e) => e.target !== id || Number(e.targetHandle!.slice(6)) < count),
    }),
    add: (type, p) => commit({ nodes: [...get().nodes.map((n) => ({ ...n, selected: false })),
      node(crypto.randomUUID(), type, Math.round(p.x / 20) * 20, Math.round(p.y / 20) * 20, true)] }),
    wire: (c, replacing) => {
      const result = check(get(), c, replacing)
      if (typeof result === 'string') return set({ message: result })
      commit({ edges: [...get().edges.filter((e) => e.id !== replacing), edge({ id: crypto.randomUUID(), ...result })] })
    },
    remove: () => {
      const gone = new Set(selection().nodes.map((n) => n.id))
      const edges = get().edges.filter((e) => !e.selected && !gone.has(e.source) && !gone.has(e.target))
      if (gone.size || edges.length !== get().edges.length) commit({ nodes: get().nodes.filter((n) => !n.selected), edges })
    },
    copy: () => set({ clipboard: selection() }),
    paste: () => { insert(get().clipboard); set({ clipboard: selection() }) },
    duplicate: () => insert(selection()),
    undo: () => set((s) => s.past.length ? { ...s.past.at(-1)!, past: s.past.slice(0, -1), future: [snap(), ...s.future] } : s),
    redo: () => set((s) => s.future.length ? { ...s.future[0]!, past: [...s.past, snap()], future: s.future.slice(1) } : s),
    selectAll: () => set((s) => ({ nodes: s.nodes.map((n) => ({ ...n, selected: true })) })),
  }
})

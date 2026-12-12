import { create } from 'zustand'
import { names } from '../core/analysis/truthTable'
import { simulate, type Memory, type Signals } from '../core/simulation/engine'
import { toParts, toWires, useEditor } from './editor'

interface Simulation {
  signals: Signals; memory: Map<string, Memory>; labels: Map<string, string>; live: Record<string, number>
  unstable: boolean; running: boolean; clock: number; hz: number
  refresh: () => void; press: (id: string, value: number) => void
  step: () => void; toggleRun: () => void; setHz: (hz: number) => void; reset: () => void
}
let timer: ReturnType<typeof setInterval> | undefined

export const useSim = create<Simulation>()((set, get) => {
  const start = () => { clearInterval(timer); timer = setInterval(() => get().step(), 500 / get().hz) }
  return {
    signals: new Map(), memory: new Map(), labels: new Map(), live: {}, unstable: false, running: false, clock: 0, hz: 1,
    refresh: () => {
      const { nodes, edges } = useEditor.getState()
      const { live, clock, signals, memory } = get()
      const parts = toParts(nodes).map((p) => p.type === 'clock' ? { ...p, value: clock }
        : p.type === 'button' ? { ...p, value: live[p.id] ?? 0 } : p)
      set({ ...simulate(parts, toWires(edges), signals, memory), labels: names(parts) })
    },
    press: (id, value) => { set((s) => ({ live: { ...s.live, [id]: value } })); get().refresh() },
    step: () => { set((s) => ({ clock: s.clock ? 0 : 1 })); get().refresh() },
    toggleRun: () => { if (get().running) clearInterval(timer); else start(); set((s) => ({ running: !s.running })) },
    setHz: (hz) => { set({ hz }); if (get().running) start() },
    reset: () => {
      clearInterval(timer)
      set({ running: false, clock: 0, live: {}, signals: new Map(), memory: new Map() })
      useEditor.getState().setValues(() => 0)
      get().refresh()
    },
  }
})

const logic = (s: ReturnType<typeof useEditor.getState>) =>
  JSON.stringify([toParts(s.nodes), toWires(s.edges)])
useEditor.subscribe((s, before) => {
  if ((s.nodes !== before.nodes || s.edges !== before.edges) && logic(s) !== logic(before)) useSim.getState().refresh()
})

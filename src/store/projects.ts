import { del, set as put, values } from 'idb-keyval'
import { create } from 'zustand'
import { newCircuit, newProject, parseProject, type Project } from '../storage/format'
import { toParts, toWires, useEditor } from './editor'

interface Workspace {
  projects: Project[]; projectId: string; circuitId: string; error: string
  init: () => Promise<void>; save: () => void; open: (projectId: string, circuitId?: string) => void
  create: () => void; duplicate: () => void; remove: () => void; rename: (name: string) => void
  addCircuit: () => void; renameCircuit: (name: string) => void; removeCircuit: () => void
  importText: (text: string) => void
}
let starting: Promise<void> | undefined

export const useProjects = create<Workspace>()((set, get) => {
  const current = () => get().projects.find((p) => p.id === get().projectId)!
  const failed = () => set({ error: 'No se pudo guardar en el navegador. Exporta el proyecto para no perderlo.' })
  const store = (p: Project) => {
    const next = { ...p, updatedAt: Date.now() }
    set((s) => ({ projects: s.projects.some((x) => x.id === p.id) ? s.projects.map((x) => x.id === p.id ? next : x) : [...s.projects, next] }))
    put(next.id, next).then(() => set({ error: '' }), failed)
  }
  const show = (p: Project, circuitId?: string) => {
    const c = p.circuits.find((x) => x.id === circuitId) ?? p.circuits[0]!
    set({ projectId: p.id, circuitId: c.id })
    useEditor.getState().load(c.parts, c.wires)
  }
  const addProject = (p: Project) => { get().save(); store(p); show(p) }
  return {
    projects: [], projectId: '', circuitId: '', error: '',
    init: () => starting ??= (async () => {
      let found: Project[] = []
      try { found = (await values<Project>()).sort((a, b) => b.updatedAt - a.updatedAt) } catch { failed() }
      if (found[0]) { set({ projects: found }); show(found[0]) } else addProject(newProject('Mi proyecto'))
    })(),
    save: () => {
      const p = current()
      if (!p) return
      const { nodes, edges } = useEditor.getState()
      const parts = toParts(nodes), wires = toWires(edges)
      const c = p.circuits.find((x) => x.id === get().circuitId)!
      if (JSON.stringify([c.parts, c.wires]) !== JSON.stringify([parts, wires]))
        store({ ...p, circuits: p.circuits.map((x) => x.id === c.id ? { ...x, parts, wires } : x) })
    },
    open: (id, circuitId) => { get().save(); show(get().projects.find((p) => p.id === id)!, circuitId) },
    create: () => addProject(newProject(`Proyecto ${get().projects.length + 1}`)),
    duplicate: () => { get().save(); const p = current(); addProject({ ...structuredClone(p), id: crypto.randomUUID(), name: `${p.name} (copia)` }) },
    remove: () => {
      const id = get().projectId
      set((s) => ({ projects: s.projects.filter((p) => p.id !== id), projectId: '' }))
      del(id).catch(failed)
      const next = get().projects[0]
      if (next) show(next); else addProject(newProject('Mi proyecto'))
    },
    rename: (name) => store({ ...current(), name }),
    addCircuit: () => {
      get().save()
      const c = newCircuit(`Circuito ${current().circuits.length + 1}`)
      store({ ...current(), circuits: [...current().circuits, c] }); show(current(), c.id)
    },
    renameCircuit: (name) => store({ ...current(), circuits: current().circuits.map((c) => c.id === get().circuitId ? { ...c, name } : c) }),
    removeCircuit: () => {
      if (current().circuits.length < 2) return
      store({ ...current(), circuits: current().circuits.filter((c) => c.id !== get().circuitId) }); show(current())
    },
    importText: (text) => {
      try { addProject({ ...parseProject(text), id: crypto.randomUUID() }) }
      catch { set({ error: 'El archivo no es un proyecto válido de LogicLab.' }) }
    },
  }
})

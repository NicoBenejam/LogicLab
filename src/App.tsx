import { ReactFlowProvider, useReactFlow } from '@xyflow/react'
import { useEffect, useRef, useState } from 'react'
import { CATALOG, type ComponentType } from './core/components/catalog'
import { Canvas } from './features/editor/Canvas'
import { ProjectBar } from './features/projects/ProjectBar'
import { ExercisePanel } from './features/exercises/ExercisePanel'
import { Learn } from './features/learn/Learn'
import { Tools } from './features/tools/Tools'
import { TruthPanel } from './features/truth-table/TruthPanel'
import { exportImage } from './features/editor/exportImage'
import { useEditor } from './store/editor'
import { useSim } from './store/simulation'
import { button } from './ui/styles'

const types = Object.keys(CATALOG) as ComponentType[]
const categories = [...new Set(types.map((t) => CATALOG[t].category))]

function Editor() {
  const s = useEditor()
  const sim = useSim()
  const [tools, setTools] = useState(false)
  const [learn, setLearn] = useState(false)
  const [panel, setPanel] = useState<'table' | 'exercises' | ''>('exercises')
  const area = useRef<HTMLElement>(null)
  const { screenToFlowPosition, getNodes, getNodesBounds } = useReactFlow()
  const hasSelection = s.nodes.some((n) => n.selected)
  const canDelete = hasSelection || s.edges.some((e) => e.selected)

  const addAtCenter = (type: ComponentType) => {
    const r = area.current!.getBoundingClientRect()
    const offset = (s.nodes.length % 6) * 20
    s.add(type, screenToFlowPosition({ x: r.x + r.width / 2 + offset, y: r.y + r.height / 2 + offset }))
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, select') || document.querySelector('[role=dialog]:not([hidden])')) return
      const a = useEditor.getState()
      const key = e.key.toLowerCase()
      const action = e.ctrlKey || e.metaKey
        ? { z: e.shiftKey ? a.redo : a.undo, y: a.redo, c: a.copy, v: a.paste, d: a.duplicate, a: a.selectAll }[key]
        : { delete: a.remove, backspace: a.remove }[key]
      if (action) { e.preventDefault(); action() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="grid h-screen grid-cols-[11rem_1fr_auto] grid-rows-[auto_1fr] bg-slate-900 text-sm text-slate-100">
      <header className="col-span-3 flex flex-wrap items-center gap-2 border-b border-slate-700 px-3 py-2">
        <strong className="mr-4 text-base">LogicLab</strong>
        <button className={button} onClick={s.undo} disabled={!s.past.length}>Deshacer</button>
        <button className={button} onClick={s.redo} disabled={!s.future.length}>Rehacer</button>
        <button className={button} onClick={s.duplicate} disabled={!hasSelection}>Duplicar</button>
        <button className={button} onClick={s.remove} disabled={!canDelete}>Eliminar</button>
        {s.message && <span role="alert" className="text-amber-400">{s.message}</span>}
        <button className={button} onClick={sim.toggleRun}>{sim.running ? 'Pausar' : 'Simular'}</button>
        <button className={button} onClick={sim.step}>Paso</button>
        <button className={button} onClick={sim.reset}>Reiniciar</button>
        <select aria-label="Frecuencia del reloj" className="rounded bg-slate-800 px-2 py-1" value={sim.hz} onChange={(e) => sim.setHz(+e.target.value)}>
          {[1, 2, 5].map((v) => <option key={v} value={v}>{v} Hz</option>)}
        </select>
        <button className={button} aria-pressed={panel === 'table'} onClick={() => setPanel(panel === 'table' ? '' : 'table')}>Tabla de verdad</button>
        <button className={button} aria-pressed={panel === 'exercises'} onClick={() => setPanel(panel === 'exercises' ? '' : 'exercises')}>Ejercicios</button>
        <button className={button} onClick={() => setTools(true)}>Herramientas</button>
        <button className={button} disabled={!s.nodes.length} onClick={() => exportImage(getNodesBounds(getNodes()))
          .catch(() => useEditor.setState({ message: 'No se pudo exportar la imagen.' }))}>Exportar PNG</button>
        <button className={button} onClick={() => setLearn(true)}>Aprender</button>
        {sim.unstable && <span role="alert" className="text-amber-400">El circuito oscila (realimentación inestable).</span>}
        <ProjectBar />
      </header>
      <nav className="overflow-auto border-r border-slate-700 p-2">
        {categories.map((c) => (
          <section key={c}>
            <h2 className="my-2 text-slate-400">{c}</h2>
            {types.filter((t) => CATALOG[t].category === c).map((t) => (
              <button key={t} className={`${button} mb-1 w-full cursor-grab`} draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', t)} onClick={() => addAtCenter(t)}>
                {CATALOG[t].label}
              </button>
            ))}
          </section>
        ))}
      </nav>
      <main ref={area} className="min-h-0 min-w-0"><Canvas /></main>
      {panel === 'table' && <TruthPanel />}
      {panel === 'exercises' && <ExercisePanel />}
      <Tools open={tools} close={() => setTools(false)} />
      <Learn open={learn} close={() => setLearn(false)} />
    </div>
  )
}

export default function App() {
  return <ReactFlowProvider><Editor /></ReactFlowProvider>
}

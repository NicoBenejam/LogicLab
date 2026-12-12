import { useEffect, useRef, useState } from 'react'
import { useProjects } from '../../store/projects'
import { button, field } from '../../ui/styles'

function ConfirmButton({ label, onConfirm, disabled }: { label: string; onConfirm: () => void; disabled?: boolean }) {
  const [armed, setArmed] = useState(false)
  return (
    <button className={button} disabled={disabled} onBlur={() => setArmed(false)}
      onClick={(e) => { if (armed) onConfirm(); else e.currentTarget.focus(); setArmed(!armed) }}>
      {armed ? '¿Seguro?' : label}
    </button>
  )
}

export function ProjectBar() {
  const w = useProjects()
  const file = useRef<HTMLInputElement>(null)
  useEffect(() => { void useProjects.getState().init() }, [])
  const project = w.projects.find((p) => p.id === w.projectId)
  if (!project) return null
  const circuit = project.circuits.find((c) => c.id === w.circuitId)!

  const exportFile = () => {
    w.save()
    const data = useProjects.getState().projects.find((p) => p.id === w.projectId)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    a.download = `${project.name || 'proyecto'}.logiclab.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  return (
    <div className="flex w-full flex-wrap items-center gap-2">
      <select aria-label="Abrir proyecto" className={field} value={project.id} onChange={(e) => w.open(e.target.value)}>
        {w.projects.map((p) => <option key={p.id} value={p.id}>{p.name || 'Sin nombre'}</option>)}
      </select>
      <input aria-label="Nombre del proyecto" className={field} value={project.name} onChange={(e) => w.rename(e.target.value)} />
      <button className={button} onClick={w.create}>Nuevo</button>
      <button className={button} onClick={w.duplicate}>Duplicar proyecto</button>
      <ConfirmButton key={project.id} label="Borrar proyecto" onConfirm={w.remove} />
      <button className={button} onClick={exportFile}>Exportar</button>
      <button className={button} onClick={() => file.current!.click()}>Importar</button>
      <input ref={file} type="file" accept=".json" hidden onChange={async (e) => {
        const f = e.target.files?.[0]
        e.target.value = ''
        if (f) w.importText(await f.text())
      }} />
      <div className="flex w-full flex-wrap items-center gap-2">
        {project.circuits.map((c) => (
          <button key={c.id} aria-pressed={c.id === circuit.id} className={`${button} ${c.id === circuit.id ? 'border-sky-400 bg-slate-700' : ''}`}
            onClick={() => w.open(project.id, c.id)}>{c.name || 'Sin nombre'}</button>
        ))}
        <button className={button} onClick={w.addCircuit}>+ Circuito</button>
        <input aria-label="Nombre del circuito" className={field} value={circuit.name} onChange={(e) => w.renameCircuit(e.target.value)} />
        <ConfirmButton key={circuit.id} label="Borrar circuito" disabled={project.circuits.length < 2} onConfirm={w.removeCircuit} />
        {w.error && <span role="alert" className="text-amber-400">{w.error}</span>}
      </div>
    </div>
  )
}

import { Panel } from '@xyflow/react'
import { CATALOG } from '../../core/components/catalog'
import { useEditor } from '../../store/editor'
import { field } from '../../ui/styles'

export function Properties() {
  const nodes = useEditor((s) => s.nodes)
  const setInputs = useEditor((s) => s.setInputs)
  const setValues = useEditor((s) => s.setValues)
  const selected = nodes.filter((n) => n.selected)
  const node = selected.length === 1 ? selected[0] : undefined
  if (!node) return null
  const { type, inputs, value } = node.data
  const def = CATALOG[type]
  return (
    <Panel position="top-right" className="space-y-2 rounded-lg border border-slate-600 bg-slate-800 p-3 text-xs">
      <h2 className="text-sm font-semibold">{def.label}</h2>
      <p className="text-slate-400">{def.category}</p>
      {def.category === 'Puertas' && type !== 'not' && (
        <label className="block">Entradas <select className={field} value={inputs ?? 2} onChange={(e) => setInputs(node.id, +e.target.value)}>
          {[2, 3, 4, 5, 6, 7, 8].map((v) => <option key={v}>{v}</option>)}
        </select></label>
      )}
      {type === 'binary' && (
        <label className="block">Valor <input className={`${field} w-16`} type="number" min={0} max={15} value={value ?? 0}
          onChange={(e) => setValues((id) => (id === node.id ? Math.max(0, Math.min(15, Math.trunc(+e.target.value))) : undefined))} /></label>
      )}
    </Panel>
  )
}

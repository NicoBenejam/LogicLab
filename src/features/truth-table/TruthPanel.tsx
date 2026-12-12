import { useState } from 'react'
import { fromTable } from '../../core/analysis/fromTable'
import { truthTable } from '../../core/analysis/truthTable'
import { toParts, toWires, useEditor } from '../../store/editor'
import { button, field } from '../../ui/styles'

export function TruthPanel() {
  const { nodes, edges, setValues, replace } = useEditor()
  const [n, setN] = useState(2)
  const [wanted, setWanted] = useState<number[]>([0, 0, 0, 1])
  const parts = toParts(nodes)
  const table = truthTable(parts, toWires(edges))
  const cell = 'border border-slate-700 px-2'
  return (
    <aside className="w-64 overflow-auto border-l border-slate-700 p-3">
      <h2 className="mb-2 font-semibold">Tabla de verdad</h2>
      {typeof table === 'string' ? <p className="text-slate-400">{table}</p> : (
        <table className="w-full text-center">
          <thead><tr>{[...table.vars, ...table.outputs].map((h) => <th key={h} className={cell}>{h}</th>)}</tr></thead>
          <tbody>{table.rows.map((row, i) => {
            const current = [...row.values].every(([id, v]) => (parts.find((p) => p.id === id)!.value ?? 0) === v)
            return (
              <tr key={i} tabIndex={0} className={`cursor-pointer ${current ? 'bg-sky-700' : 'hover:bg-slate-800'}`}
                onClick={() => setValues((id) => row.values.get(id))}
                onKeyDown={(e) => e.key === 'Enter' && setValues((id) => row.values.get(id))}>
                {row.bits.map((b, k) => <td key={k} className={cell}>{b}</td>)}
                {row.outputs.map((o, k) => <td key={`s${k}`} className={`${cell} font-bold`}>{o ?? '?'}</td>)}
              </tr>
            )
          })}</tbody>
        </table>
      )}
      <h2 className="mt-5 mb-2 font-semibold">Crear circuito desde tabla</h2>
      <label>Variables <select className={field} value={n} onChange={(e) => { setN(+e.target.value); setWanted(Array(2 ** +e.target.value).fill(0)) }}>
        {[2, 3, 4].map((v) => <option key={v}>{v}</option>)}
      </select></label>
      <ul className="my-2">{wanted.map((o, i) => (
        <li key={i} className="flex justify-between font-mono">{i.toString(2).padStart(n, '0')}
          <button className="w-8 border border-slate-600" onClick={() => setWanted(wanted.map((v, k) => (k === i ? 1 - v : v)))}>{o}</button>
        </li>
      ))}</ul>
      <button className={button} onClick={() => { const c = fromTable(n, wanted); replace(c.parts, c.wires) }}>Generar circuito</button>
      <p className="mt-1 text-slate-400">Sustituye el circuito actual. Puedes deshacerlo.</p>
    </aside>
  )
}

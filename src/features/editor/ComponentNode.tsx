import { Handle, Position, type NodeProps } from '@xyflow/react'
import { CATALOG } from '../../core/components/catalog'
import { out, type Signal } from '../../core/simulation/engine'
import { useEditor, type CircuitNode } from '../../store/editor'
import { useSim } from '../../store/simulation'
import { color } from '../../ui/styles'

const SEGMENTS = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111, 119, 124, 57, 94, 121, 113]
const BARS = ['10,2,20,5', '31,6,5,18', '31,28,5,18', '10,45,20,5', '4,28,5,18', '4,6,5,18', '10,24,20,5']

export function ComponentNode({ id, data, selected }: NodeProps<CircuitNode>) {
  const def = CATALOG[data.type]
  const signals = useSim((s) => s.signals)
  const label = useSim((s) => s.labels.get(id))
  const pressed = useSim((s) => s.live[id] ?? 0)
  const clock = useSim((s) => s.clock)
  const press = useSim((s) => s.press)
  const edges = useEditor((s) => s.edges)
  const setValues = useEditor((s) => s.setValues)
  const ins: Signal[] = Array.from({ length: data.inputs ?? def.inputs }, (_, i) => {
    const e = edges.find((x) => x.target === id && x.targetHandle === `target${i}`)
    return e ? signals.get(out(e.source, Number(e.sourceHandle!.slice(6)))) ?? null : null
  })
  const value = data.value ?? 0
  const set = (v: number) => setValues((n) => (n === id ? v : undefined))
  const pins = (values: Signal[], type: 'source' | 'target') => values.map((v, i) => (
    <Handle key={`${type}${i}`} id={`${type}${i}`} type={type}
      position={type === 'source' ? Position.Right : Position.Left}
      style={{ top: `${((i + 1) * 100) / (values.length + 1)}%`, background: color(v), width: 9, height: 9 }} />
  ))
  const control = 'nodrag rounded border border-slate-500 px-2 font-mono'
  const number = ins.includes(null) ? null : ins.reduce<number>((a, v, i) => a | (v! << i), 0)

  let body = <span>{def.label}</span>
  const rows = Math.max(data.inputs ?? def.inputs, def.outputs)
  const names = def.category === 'Combinacionales' || def.category === 'Secuenciales'
  const pinNames = (list: string[], side: string) => names && list.map((name, i) => (
    <small key={side + name} className={`pointer-events-none absolute ${side} -translate-y-1/2 text-[9px] text-slate-400`}
      style={{ top: `${((i + 1) * 100) / (list.length + 1)}%` }}>{name}</small>
  ))
  if (data.type === 'switch') body = <button className={control} onClick={() => set(value ? 0 : 1)}>{label} = {value}</button>
  if (data.type === 'button') body = <button className={control} onPointerDown={() => press(id, 1)}
    onPointerUp={() => press(id, 0)} onPointerLeave={() => pressed && press(id, 0)}>{label} pulsar</button>
  if (data.type === 'binary') body = <button className={control} title="Sumar 1" onClick={() => set((value + 1) % 16)}>{label} {value.toString(2).padStart(4, '0')}</button>
  if (data.type === 'clock') body = <span>Reloj {clock}</span>
  if (data.type === 'led') body = <span className="flex items-center gap-2"><i className="size-5 rounded-full" style={{ background: ins[0] === 1 ? color(1) : '#334155' }} />{label}</span>
  if (data.type === 'probe') body = <span className="text-base" style={{ color: color(ins[0]!) }}>{label} = {ins[0] ?? '?'}</span>
  if (data.type === 'seven') body = (
    <svg viewBox="0 0 40 52" className="h-20" aria-label={`Display ${number?.toString(16) ?? 'desconocido'}`}>
      {BARS.map((bar, i) => {
        const [x, y, w, h] = bar.split(',')
        const on = number === null ? i === 6 : (SEGMENTS[number]! >> i) & 1
        return <rect key={i} x={x} y={y} width={w} height={h} fill={on ? color(1) : '#334155'} />
      })}
    </svg>
  )
  return (
    <div style={{ height: Math.max(64, data.type === 'seven' ? 96 : rows * 22 + 8), width: names ? 120 : 96 }}
      className={`grid place-items-center rounded-md border-2 bg-slate-800 text-xs font-semibold ${selected ? 'border-sky-400' : 'border-slate-500'}`}>
      {pins(ins, 'target')}{pinNames(def.ins, 'left-2')}{pinNames(def.outs, 'right-2')}{body}{pins(Array.from({ length: def.outputs }, (_, i) => signals.get(out(id, i)) ?? null), 'source')}
    </div>
  )
}

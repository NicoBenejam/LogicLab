import type { Part, Wire } from '../core/circuit'
import { toCircuit } from '../core/boolean/circuit'
import { parse } from '../core/boolean/expression'
import { CATALOG } from '../core/components/catalog'
import type { Lesson } from './lessons'

export function demoCircuit(demo: NonNullable<Lesson['demo']>) {
  if ('expr' in demo) return toCircuit(parse(demo.expr))
  const def = CATALOG[demo.part], id = () => crypto.randomUUID()
  const main: Part = { id: id(), type: demo.part, x: 240, y: 80 }
  const parts: Part[] = [main], wires: Wire[] = []
  def.ins.forEach((name, i) => {
    const source: Part = { id: id(), type: name === 'CLK' ? 'clock' : 'switch', x: 0, y: i * 100 }
    parts.push(source)
    wires.push({ id: id(), from: source.id, fromPin: 0, to: main.id, toPin: i })
  })
  def.outs.forEach((_, i) => {
    const led: Part = { id: id(), type: 'led', x: 480, y: i * 100 }
    parts.push(led)
    wires.push({ id: id(), from: main.id, fromPin: i, to: led.id, toPin: 0 })
  })
  return { parts, wires }
}

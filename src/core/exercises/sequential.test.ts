import { expect, test } from 'vitest'
import type { Part, Wire } from '../circuit'
import { simulate, out } from '../simulation/engine'
import { GENERATORS, grade } from './exercises'

const part = (id: string, type: Part['type'], value?: number, inputs?: number): Part => ({ id, type, x: 0, y: id.charCodeAt(0), value, inputs })
const wire = (from: string, to: string, toPin: number, fromPin = 0): Wire => ({ id: `${from}${fromPin}${to}${toPin}`, from, fromPin, to, toPin })

test('divisor entre 2 y contador de 2 bits', () => {
  const base = [part('k', 'clock'), part('p', 'd'), part('s', 'led')]
  const toggle = [wire('k', 'p', 1), wire('p', 'p', 0, 1), wire('p', 's', 0)]
  expect(grade(GENERATORS.Secuencial[0]!(), base, toggle).ok).toBe(true)
  const counter = [...toggle, wire('p', 'x', 0), wire('q', 'x', 1), wire('x', 'q', 0), wire('k', 'q', 1), wire('q', 't', 0)]
  const parts = [...base, part('q', 'd'), part('x', 'xor'), part('t', 'led')]
  expect(grade(GENERATORS.Secuencial[2]!(), parts, counter).ok).toBe(true)
  expect(grade(GENERATORS.Secuencial[2]!(), parts, counter.map((w) => w.to === 'x' && w.toPin === 1 ? wire('p', 'x', 1) : w)).message).toMatch('pulso')
})
test('puerta AND de 4 entradas', () => {
  const ids = ['a', 'b', 'c', 'd']
  const r = simulate([...ids.map((i) => part(i, 'switch', 1)), part('g', 'and', 0, 4)], ids.map((i, k) => wire(i, 'g', k)))
  expect(r.signals.get(out('g'))).toBe(1)
})
test('rendimiento: cadena de 2000 puertas', () => {
  const parts = [part('in', 'switch', 0), ...Array.from({ length: 2000 }, (_, i) => part(`n${i}`, 'not'))]
  const wires = parts.slice(1).map((p, i) => wire(parts[i]!.id, p.id, 0))
  const first = simulate(parts, wires)
  const start = performance.now()
  const next = simulate([part('in', 'switch', 1), ...parts.slice(1)], wires, first.signals)
  console.log('MS_CAMBIO', Math.round(performance.now() - start))
  expect(next.signals.get(out('n1999'))).toBe(1)
})

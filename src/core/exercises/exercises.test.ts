import { expect, test } from 'vitest'
import type { Part, Wire } from '../circuit'
import { fromTable } from '../analysis/fromTable'
import { out, simulate } from '../simulation/engine'
import { fromRandomTable, GENERATORS, grade } from './exercises'

const wire = (from: string, to: string, toPin: number, fromPin = 0): Wire => ({ id: `${from}${fromPin}${to}${toPin}`, from, fromPin, to, toPin })
const part = (id: string, type: Part['type'], value?: number): Part => ({ id, type, x: 0, y: id.charCodeAt(0), value })

test('acepta una solución equivalente y rechaza una errónea', () => {
  for (const n of [2, 3, 4]) {
    const e = fromRandomTable(n)
    const column = Array.from({ length: 2 ** n }, (_, i) => e.expected([...i.toString(2).padStart(n, '0')].map(Number))[0]!)
    const good = fromTable(n, column), wrong = fromTable(n, column.map((v) => 1 - v))
    expect(grade(e, good.parts, good.wires).ok).toBe(true)
    expect(grade(e, wrong.parts, wrong.wires).message).toMatch('debería')
  }
})
test('XOR con cuatro NAND', () => {
  const e = GENERATORS.Medio[2]!()
  const parts = [part('a', 'switch'), part('b', 'switch'), part('c', 'nand'), part('d', 'nand'), part('e', 'nand'), part('f', 'nand'), part('s', 'led')]
  const wires = [wire('a', 'c', 0), wire('b', 'c', 1), wire('a', 'd', 0), wire('c', 'd', 1), wire('c', 'e', 0), wire('b', 'e', 1), wire('d', 'f', 0), wire('e', 'f', 1), wire('f', 's', 0)]
  expect(grade(e, parts, wires).ok).toBe(true)
  expect(grade(e, [...parts, part('x', 'xor')], wires).message).toMatch('no puedes usar')
})
test('registro de desplazamiento y contador avanzan una etapa por flanco', () => {
  const wires = [wire('a', 'p', 0), wire('k', 'p', 1), wire('p', 'q', 0), wire('k', 'q', 1), wire('k', 'z', 0)]
  let signals = new Map(), memory = new Map()
  const tick = (clk: number) => ({ signals, memory } = simulate([part('a', 'switch', 1), part('k', 'switch', clk), part('p', 'd'), part('q', 'd'), part('z', 'counter')], wires, signals, memory))
  tick(0); tick(1)
  expect([signals.get(out('p')), signals.get(out('q')), signals.get(out('z'))]).toEqual([1, 0, 1])
  tick(0); tick(1)
  expect([signals.get(out('q')), signals.get(out('z')), signals.get(out('z', 1))]).toEqual([1, 0, 1])
})

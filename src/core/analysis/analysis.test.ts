import { expect, test } from 'vitest'
import { simulate, out } from '../simulation/engine'
import type { Part, Wire } from '../circuit'
import { fromTable } from './fromTable'
import { truthTable } from './truthTable'

test.each(['and', 'or', 'nand', 'nor', 'xor', 'xnor'] as const)('tabla de %s', (type) => {
  const parts: Part[] = [
    { id: 'a', type: 'switch', x: 0, y: 0 }, { id: 'b', type: 'switch', x: 0, y: 1 },
    { id: 'g', type, x: 1, y: 0 }, { id: 's', type: 'led', x: 2, y: 0 }]
  const wires: Wire[] = [['a', 'g', 0], ['b', 'g', 1], ['g', 's', 0]].map(([from, to, pin], i) =>
    ({ id: `${i}`, from: from as string, fromPin: 0, to: to as string, toPin: pin as number }))
  const t = truthTable(parts, wires)
  const expected = { and: '0001', or: '0111', nand: '1110', nor: '1000', xor: '0110', xnor: '1001' }[type]
  expect(typeof t !== 'string' && t.rows.map((r) => r.outputs[0]).join('')).toBe(expected)
})
test('generar desde tabla reproduce todas las funciones de 2 y 3 variables', () => {
  for (const n of [2, 3]) for (let f = 0; f < 2 ** 2 ** n; f++) {
    const wanted = Array.from({ length: 2 ** n }, (_, i) => (f >> i) & 1)
    const c = fromTable(n, wanted), t = truthTable(c.parts, c.wires)
    expect(typeof t !== 'string' && t.rows.map((r) => r.outputs[0])).toEqual(wanted)
  }
})
test('detecta oscilación', () => {
  const r = simulate([{ id: 'n', type: 'not', x: 0, y: 0 }], [{ id: 'w', from: 'n', fromPin: 0, to: 'n', toPin: 0 }], new Map([[out('n'), 0]]))
  expect(r.unstable).toBe(true)
})

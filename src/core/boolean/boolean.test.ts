import { expect, test } from 'vitest'
import { truthTable } from '../analysis/truthTable'
import { toCircuit, toExpressions } from './circuit'
import { column, parse } from './expression'
import { calculate, parseNumber } from './numbers'
import { simplify } from './simplify'

test('la simplificación es equivalente', () => {
  for (const n of [3, 4]) for (let k = 0; k < 256; k++) {
    const f = n === 3 ? k : (k * 257 + 4099) % 65536
    const cells = Array.from({ length: 2 ** n }, (_, i) => (f >> i) & 1)
    expect(column(parse(simplify(n, cells).text), n)).toEqual(cells)
  }
  expect(simplify(2, [0, 2, 1, 1]).text).toBe('A')
})
test('expresión → circuito → expresión', () => {
  const e = parse("(A + B')C ^ AB")
  const c = toCircuit(e), table = truthTable(c.parts, c.wires)
  expect(typeof table !== 'string' && table.rows.map((r) => r.outputs[0])).toEqual(column(e))
  expect(column(parse(toExpressions(c.parts, c.wires)[0]!))).toEqual(column(e))
  expect(() => parse('A+')).toThrow()
})
test('conversión y cálculo', () => {
  expect(parseNumber('ff', 16)).toBe(255n)
  expect(parseNumber('12', 2)).toBeNull()
  expect(calculate(5n, '+', 3n)).toBe('1000 (decimal 8)')
})

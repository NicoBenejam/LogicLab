import { beforeEach, expect, test } from 'vitest'
import { newProject, parseProject } from '../storage/format'
import { toWires, useEditor } from './editor'
const s = () => useEditor.getState()
const link = (a: number, b: number, h = 'target0') =>
  s().wire({ source: s().nodes[a]!.id, sourceHandle: 'source0', target: s().nodes[b]!.id, targetHandle: h })
beforeEach(() => { s().load([], []); s().add('switch', { x: 13, y: 27 }); s().add('and', { x: 200, y: 0 }) })

test('cablea, rechaza conexiones erróneas y deshace', () => {
  link(0, 1); expect(s().edges).toHaveLength(1)
  link(0, 1); expect(s().message).toMatch('ya tiene')
  link(0, 0, 'source0'); expect(s().message).toMatch('Cortocircuito')
  link(0, 1, 'target9'); expect(s().edges).toHaveLength(1)
  s().undo(); expect(s().edges).toHaveLength(0)
  s().redo(); expect(s().edges).toHaveLength(1)
})
test('duplica con sus cables y borra', () => {
  link(0, 1); s().selectAll(); s().duplicate()
  expect(s().edges).toHaveLength(2)
  s().selectAll(); s().remove(); expect(s().edges).toHaveLength(0)
})
test('importar valida el archivo', () => {
  link(0, 1)
  const p = newProject('x')
  p.circuits[0]!.parts = s().nodes.map((n) => ({ id: n.id, type: n.data.type, ...n.position }))
  p.circuits[0]!.wires = toWires(s().edges)
  expect(parseProject(JSON.stringify(p))).toEqual(p)
  p.circuits[0]!.wires[0]!.toPin = 7
  expect(() => parseProject(JSON.stringify(p))).toThrow()
})

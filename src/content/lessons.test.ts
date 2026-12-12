import { expect, test } from 'vitest'
import { parseProject, newProject } from '../storage/format'
import { demoCircuit } from './demo'
import { LESSONS } from './lessons'

test('las lecciones están completas y sus ejemplos son circuitos válidos', () => {
  expect(LESSONS).toHaveLength(18)
  for (const l of LESSONS) {
    expect(l.test.length).toBe(2)
    for (const [, options, correct] of l.test) expect(options[correct]).toBeTruthy()
    if (l.demo) {
      const p = newProject('t')
      Object.assign(p.circuits[0]!, demoCircuit(l.demo))
      expect(() => parseProject(JSON.stringify(p))).not.toThrow()
    }
  }
})

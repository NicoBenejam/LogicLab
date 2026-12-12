import { inputCount, type Part, type Wire } from '../circuit'
import { CATALOG, type ComponentType } from '../components/catalog'
import { inputParts, outputParts, truthTable } from '../analysis/truthTable'
import { inputs, simulate } from '../simulation/engine'

export interface Exercise {
  title: string; statement: string; vars: number; outputs: number
  expected: (bits: number[]) => number[]; allowed: ComponentType[]
  concept: string; hints: string[]; table?: boolean
  /** Secuenciales: entradas y salidas esperadas en cada pulso de reloj. */
  seq?: { inputs: number[][]; outputs: number[][] }
}
export type Level = 'Fácil' | 'Medio' | 'Difícil' | 'Secuencial'
const GATES: ComponentType[] = ['and', 'or', 'not', 'nand', 'nor', 'xor', 'xnor']
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]!

export function fromRandomTable(vars: number): Exercise {
  const size = 2 ** vars
  const f = 1 + Math.floor(Math.random() * (2 ** size - 2))
  const column = Array.from({ length: size }, (_, i) => Math.floor(f / 2 ** i) % 2)
  return {
    title: `Tabla de verdad de ${vars} variables`, statement: 'Diseña un circuito que cumpla esta tabla.', table: true,
    vars, outputs: 1, allowed: GATES, concept: 'Tablas de verdad y suma de productos',
    expected: (b) => [column[parseInt(b.join(''), 2)]!],
    hints: ['Fíjate solo en las filas donde la salida es 1.', 'Cada una de esas filas es un producto: una AND con las variables, negando las que valen 0.', 'Une todos los productos con puertas OR.'],
  }
}

function expression(): Exercise {
  const ops = { AND: (a: number, b: number) => a & b, OR: (a: number, b: number) => a | b, XOR: (a: number, b: number) => a ^ b }
  const names = Object.keys(ops) as (keyof typeof ops)[]
  const x = pick(names), y = pick(names.filter((n) => n !== x))
  return {
    title: 'Implementa una expresión', statement: `S1 = (A ${x} B) ${y} (NOT C)`, vars: 3, outputs: 1, allowed: GATES,
    concept: 'Álgebra de Boole: orden de las operaciones', expected: ([a, b, c]) => [ops[y](ops[x](a!, b!), 1 - c!)],
    hints: ['Construye primero lo que está entre paréntesis.', 'Necesitas una puerta NOT para C.', `La última puerta, la que va al LED, es una ${y}.`],
  }
}

const fixed = (title: string, statement: string, vars: number, expected: Exercise['expected'], concept: string, hints: string[], allowed = GATES, outputs = 1): Exercise =>
  ({ title, statement, vars, outputs, expected, allowed, concept, hints })

const sequential = (title: string, statement: string, inputs: number[][], outputs: number[][], concept: string, hints: string[]): Exercise => ({
  title, statement, vars: inputs[0]!.length, outputs: outputs[0]!.length, expected: () => [],
  allowed: [...GATES, 'd', 'jk', 't', 'clock'], concept, hints, seq: { inputs, outputs },
})
const pulses = [1, 2, 3, 4, 5, 6]

export const GENERATORS: Record<Level, (() => Exercise)[]> = {
  Secuencial: [
    () => sequential('Divisor entre 2', 'S1 debe cambiar de valor en cada pulso de reloj. Empieza en 0.', pulses.map(() => []), pulses.map((k) => [k % 2]),
      'Flip-flop D y realimentación', ['Necesitas un bit de memoria.', 'El siguiente valor es el contrario del actual.', 'Un flip-flop D tiene una salida ya negada.']),
    () => {
      const d = [1, 0, 1, 1, 0, 0]
      return sequential('Desplazamiento de 2 bits', 'En cada pulso, S1 toma el valor de A y S2 el que tenía S1.', d.map((v) => [v]), d.map((v, i) => [v, d[i - 1] ?? 0]),
        'Registros de desplazamiento', ['Usa un flip-flop por cada bit.', 'Los dos comparten el mismo reloj.', 'La entrada del segundo sale del primero.'])
    },
    () => sequential('Contador de 2 bits', 'Cuenta 0, 1, 2, 3 y vuelve a 0. S1 (arriba) es el bit de menor peso.', pulses.map(() => []), pulses.map((k) => [k % 2, (k >> 1) % 2]),
      'Contadores síncronos', ['El bit bajo cambia en cada pulso.', 'El bit alto cambia solo cuando el bajo vale 1.', 'Una XOR permite invertir un bit según otro.']),
  ],
  Fácil: [
    () => fromRandomTable(2),
    () => fixed('Entradas diferentes', 'La salida debe ser 1 cuando las dos entradas sean diferentes.', 2, ([a, b]) => [a! ^ b!], 'Operación XOR',
      ['Escribe las cuatro combinaciones y marca en cuáles son distintas.', 'Hay una puerta que hace justo esto. También puedes combinar AND, OR y NOT.']),
  ],
  Medio: [
    expression,
    () => fromRandomTable(3),
    () => fixed('XOR solo con NAND', 'Construye una puerta XOR usando únicamente puertas NAND.', 2, ([a, b]) => [a! ^ b!], 'Universalidad de la puerta NAND',
      ['Empieza con una NAND de A y B.', 'Combina ese resultado con A en otra NAND, y por separado con B.', 'Bastan cuatro NAND: la última une las dos ramas.'], ['nand']),
  ],
  Difícil: [
    () => fromRandomTable(4),
    () => fixed('Sumador completo', 'Suma A, B y el acarreo C. S1 (LED de arriba) es la suma y S2 el acarreo de salida.', 3,
      ([a, b, c]) => [(a! + b! + c!) % 2, a! + b! + c! > 1 ? 1 : 0], 'Suma binaria y acarreo',
      ['La suma vale 1 cuando hay un número impar de unos.', 'El acarreo vale 1 cuando al menos dos entradas valen 1.', 'La suma son dos XOR encadenadas.'], GATES, 2),
  ],
}

export function starter(e: Exercise): Part[] {
  const make = (type: ComponentType, x: number, i: number): Part => ({ id: crypto.randomUUID(), type, x, y: 40 + i * 120 })
  return [...(e.seq ? [make('clock', 0, e.vars)] : []), ...Array.from({ length: e.vars }, (_, i) => make('switch', 0, i)),
    ...Array.from({ length: e.outputs }, (_, i) => make('led', 640, i))]

}

export interface Verdict { ok: boolean; message: string; detail?: string; values?: Map<string, number> }
const bad = (message: string): Verdict => ({ ok: false, message })

export function grade(e: Exercise, parts: Part[], wires: Wire[]): Verdict {
  const banned = parts.find((p) => !e.allowed.includes(p.type) && p.type !== 'switch' && p.type !== 'led')
  if (banned) return bad(`En este ejercicio no puedes usar ${CATALOG[banned.type].label}.`)
  if (e.seq && !parts.some((p) => p.type === 'clock')) return bad('Falta el reloj.')
  if (inputParts(parts).length !== e.vars || outputParts(parts).length !== e.outputs)
    return bad(`El circuito necesita ${e.vars} interruptores y ${e.outputs} LED.`)
  const open = parts.find((p) => Array.from({ length: inputCount(p) }, (_, i) => i).some((i) => !wires.some((w) => w.to === p.id && w.toPin === i)))
  if (open) return bad(`Hay una entrada sin conectar en ${CATALOG[open.type].label}.`)
  if (e.seq) return gradeSequence(e.seq, parts, wires)
  const table = truthTable(parts, wires)
  if (typeof table === 'string') return bad(table)
  let failures = 0, first: Verdict | undefined
  for (const row of table.rows) {
    const want = e.expected(row.bits)
    const k = want.findIndex((v, i) => row.outputs[i] !== v)
    if (k < 0) continue
    failures++
    if (first) continue
    const { signals } = simulate(parts.map((p) => ({ ...p, value: row.values.get(p.id) ?? p.value })), wires)
    const last = wires.find((w) => w.to === outputParts(parts)[k]!.id)!
    const gate = parts.find((p) => p.id === last.from)!
    first = {
      ok: false, values: row.values,
      message: `Con ${table.vars.map((v, i) => `${v}=${row.bits[i]}`).join(', ')}, S${k + 1} da ${row.outputs[k]} y debería dar ${want[k]}.`,
      detail: `Revisa la rama que termina en ${CATALOG[gate.type].label}: sus entradas valen ${inputs(gate, wires, signals).join(' y ') || 'lo que marcan los interruptores'}.`,
    }
  }
  return first ? { ...first, detail: `${first.detail} Fallan ${failures} de ${table.rows.length} casos.` } : { ok: true, message: '¡Correcto! Cumple todos los casos.' }
}

function gradeSequence(seq: NonNullable<Exercise['seq']>, parts: Part[], wires: Wire[]): Verdict {
  let state: ReturnType<typeof simulate> | undefined
  const sources = inputParts(parts), sinks = outputParts(parts)
  for (const [step, values] of seq.inputs.entries()) {
    for (const clock of [0, 1]) {
      state = simulate(parts.map((p) => p.type === 'clock' ? { ...p, value: clock }
        : sources.includes(p) ? { ...p, value: values[sources.indexOf(p)] } : p), wires, state?.signals, state?.memory)
      if (state.unstable) return bad('El circuito oscila: rompe el lazo con un flip-flop.')
    }
    for (const [k, sink] of sinks.entries()) {
      const got = inputs(sink, wires, state!.signals)[0]!, want = seq.outputs[step]![k]!
      if (got !== want) return {
        ok: false, message: `En el pulso ${step + 1}, S${k + 1} da ${got ?? '?'} y debería dar ${want}.`,
        detail: step ? 'Los pulsos anteriores eran correctos: revisa qué valor se prepara para el siguiente.' : 'Revisa la conexión del reloj y la entrada de datos.',
      }
    }
  }
  return { ok: true, message: '¡Correcto! La secuencia coincide.' }
}

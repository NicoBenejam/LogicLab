export type Expr =
  | { op: 'var'; name: string } | { op: 'const'; value: number } | { op: 'not'; a: Expr }
  | { op: 'and' | 'or' | 'xor'; a: Expr; b: Expr }

/** Precedencia: NOT, AND, XOR, OR. Variables de A a D. */
export function parse(text: string): Expr {
  const tokens = text.toUpperCase().match(/AND|XOR|NOT|OR|\S/g) ?? []
  let i = 0
  const take = (...options: string[]) => (options.includes(tokens[i] ?? '') ? (i++, true) : false)
  const fail = (): never => { throw new Error(`Expresión no válida cerca de «${tokens[i] ?? 'el final'}». Usa A–D, ', ·, +, ^ y paréntesis.`) }
  const atom = (): Expr => {
    if (take('!', '~', 'NOT')) return { op: 'not', a: atom() }
    let e: Expr
    const t = tokens[i] ?? ''
    if (take('(')) { e = or(); if (!take(')')) fail() }
    else if (/^[A-D]$/.test(t)) { i++; e = { op: 'var', name: t } }
    else if (take('0', '1')) e = { op: 'const', value: Number(t) }
    else return fail()
    while (take("'", '’')) e = { op: 'not', a: e }
    return e
  }
  const and = (): Expr => {
    let e = atom()
    while (take('·', '*', '&', 'AND') || /^([A-D01(!~]|NOT)$/.test(tokens[i] ?? '')) e = { op: 'and', a: e, b: atom() }
    return e
  }
  const xor = (): Expr => { let e = and(); while (take('^', 'XOR')) e = { op: 'xor', a: e, b: and() }; return e }
  const or = (): Expr => { let e = xor(); while (take('+', '|', 'OR')) e = { op: 'or', a: e, b: xor() }; return e }
  const result = or()
  if (i < tokens.length) fail()
  return result
}

export function evaluate(e: Expr, vars: Record<string, number>): number {
  if (e.op === 'var') return vars[e.name]!
  if (e.op === 'const') return e.value
  if (e.op === 'not') return 1 - evaluate(e.a, vars)
  const a = evaluate(e.a, vars), b = evaluate(e.b, vars)
  return e.op === 'and' ? a & b : e.op === 'or' ? a | b : a ^ b
}

/** Número de variables: desde A hasta la última letra usada (mínimo 2). */
export function arity(e: Expr): number {
  if (e.op === 'var') return Math.max(2, e.name.charCodeAt(0) - 64)
  if (e.op === 'const') return 2
  return e.op === 'not' ? arity(e.a) : Math.max(arity(e.a), arity(e.b))
}

export const column = (e: Expr, n = arity(e)) => Array.from({ length: 2 ** n }, (_, row) =>
  evaluate(e, Object.fromEntries([...'ABCD'.slice(0, n)].map((v, k) => [v, (row >> (n - 1 - k)) & 1]))))

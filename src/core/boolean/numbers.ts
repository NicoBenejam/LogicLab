export function parseNumber(text: string, base: 2 | 10 | 16): bigint | null {
  const digits = { 2: /^[01]+$/, 10: /^\d+$/, 16: /^[0-9a-f]+$/i }[base]
  return digits.test(text) ? BigInt({ 2: '0b', 10: '', 16: '0x' }[base] + text) : null
}
export function calculate(a: bigint, op: string, b: bigint): string {
  if (op === '÷') return b === 0n ? 'No se puede dividir entre 0.' : `${(a / b).toString(2)} (resto ${(a % b).toString(2)})`
  const result = { '+': a + b, '−': a - b, '×': a * b, AND: a & b, OR: a | b, XOR: a ^ b }[op]!
  return `${result.toString(2)} (decimal ${result})`
}

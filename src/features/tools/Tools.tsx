import { useState, type ReactNode } from 'react'
import { toCircuit, toExpressions } from '../../core/boolean/circuit'
import { arity, column, parse } from '../../core/boolean/expression'
import { calculate, parseNumber } from '../../core/boolean/numbers'
import { simplify } from '../../core/boolean/simplify'
import { toParts, toWires, useEditor } from '../../store/editor'
import { useProjects } from '../../store/projects'
import { button, field } from '../../ui/styles'

const cell = 'border border-slate-600 px-3 py-1 text-center'
const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3 rounded-lg border border-slate-700 p-4"><h2 className="text-base font-semibold">{title}</h2>{children}</section>
)
const gray = (bits: number) => Array.from({ length: 2 ** bits }, (_, i) => i ^ (i >> 1))

export function Tools({ open, close }: { open: boolean; close: () => void }) {
  const [text, setText] = useState("A·B + A·B' + C")
  const [note, setNote] = useState('')
  const [n, setN] = useState(3)
  const [cells, setCells] = useState<number[]>(Array(8).fill(0))
  const [active, setActive] = useState(-1)
  const [num, setNum] = useState('42')
  const [base, setBase] = useState<2 | 10 | 16>(10)
  const [a, setA] = useState('1010'), [b, setB] = useState('11'), [op, setOp] = useState('+')

  let parsed, error = ''
  try { parsed = parse(text) } catch (e) { error = (e as Error).message }
  const size = parsed ? arity(parsed) : 0
  const values = parsed ? column(parsed) : []
  const minimal = parsed ? simplify(size, values).text : ''
  const map = simplify(n, cells)
  const rowBits = Math.floor(n / 2), colBits = n - rowBits
  const number = parseNumber(num.trim(), base)
  const x = parseNumber(a, 2), y = parseNumber(b, 2)

  const build = (source: string) => {
    const circuit = toCircuit(parse(source))
    useProjects.getState().addCircuit()
    useEditor.getState().replace(circuit.parts, circuit.wires)
    close()
  }
  const read = () => {
    const { nodes, edges } = useEditor.getState()
    try {
      const list = toExpressions(toParts(nodes), toWires(edges))
      setText(list[0]!)
      setNote(list.map((e, i) => `S${i + 1} = ${e}`).join('   '))
    } catch (e) { setNote((e as Error).message) }
  }

  return (
    <div role="dialog" aria-label="Herramientas" hidden={!open} className="fixed inset-0 z-20 overflow-auto bg-slate-900 p-4 text-sm text-slate-100">
      <button className={button} onClick={close}>Volver al editor</button>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <Card title="Expresión booleana">
          <input aria-label="Expresión booleana" className={`${field} w-full font-mono`} value={text} onChange={(e) => setText(e.target.value)} />
          <p className="text-slate-400">Variables A–D. NOT: ’ o !. AND: · o juntas. OR: +. XOR: ^.</p>
          <button className={button} onClick={read}>Leer del circuito actual</button>
          {note && <p className="font-mono">{note}</p>}
          {error ? <p role="alert" className="text-amber-400">{error}</p> : <>
            <p>Simplificada: <strong className="font-mono">{minimal}</strong></p>
            <div className="flex flex-wrap gap-2">
              <button className={button} onClick={() => build(text)}>Crear circuito</button>
              <button className={button} onClick={() => build(minimal)}>Crear circuito simplificado</button>
              <button className={button} onClick={() => { setN(size); setCells(values); setActive(-1) }}>Ver en Karnaugh</button>
            </div>
            <table><tbody>
              <tr>{[...'ABCD'.slice(0, size), 'S'].map((h) => <th key={h} className={cell}>{h}</th>)}</tr>
              {values.map((v, i) => <tr key={i}>{[...i.toString(2).padStart(size, '0'), v].map((d, k) => <td key={k} className={cell}>{d}</td>)}</tr>)}
            </tbody></table>
          </>}
        </Card>
        <div className="space-y-4">
          <Card title="Mapa de Karnaugh">
            <label>Variables <select className={field} value={n} onChange={(e) => { setN(+e.target.value); setCells(Array(2 ** +e.target.value).fill(0)); setActive(-1) }}>
              {[2, 3, 4].map((v) => <option key={v}>{v}</option>)}
            </select></label>
            <table><tbody>
              <tr><th className={cell}>{'ABCD'.slice(0, rowBits)} \ {'ABCD'.slice(rowBits, n)}</th>{gray(colBits).map((c) => <th key={c} className={cell}>{c.toString(2).padStart(colBits, '0')}</th>)}</tr>
              {gray(rowBits).map((r) => <tr key={r}><th className={cell}>{r.toString(2).padStart(rowBits, '0')}</th>{gray(colBits).map((c) => {
                const i = (r << colBits) | c
                return <td key={c} className={`${cell} ${map.terms[active]?.cells.includes(i) ? 'bg-sky-700' : ''}`}>
                  <button className="w-8" onClick={() => { setCells(cells.map((v, k) => (k === i ? (v + 1) % 3 : v))); setActive(-1) }}>{['0', '1', 'X'][cells[i]!]}</button>
                </td>
              })}</tr>)}
            </tbody></table>
            <p>Resultado: <strong className="font-mono">{map.text}</strong></p>
            <div className="flex flex-wrap gap-2">{map.terms.map((t, i) => <button key={t.text} className={button} aria-pressed={i === active} onClick={() => setActive(i)}>Grupo {t.text}</button>)}</div>
            <p className="text-slate-400">Pulsa una celda para alternar 0, 1 y X (indiferente).</p>
          </Card>
          <Card title="Conversor de bases">
            <div className="flex gap-2">
              <input aria-label="Número" className={field} value={num} onChange={(e) => setNum(e.target.value)} />
              <select aria-label="Base" className={field} value={base} onChange={(e) => setBase(+e.target.value as 2 | 10 | 16)}>
                <option value={10}>Decimal</option><option value={2}>Binario</option><option value={16}>Hexadecimal</option>
              </select>
            </div>
            <p className="font-mono">{number === null ? 'Ese número no es válido en la base elegida.' : <>Decimal {String(number)}<br />Binario {number.toString(2)}<br />Hexadecimal {number.toString(16).toUpperCase()}</>}</p>
          </Card>
          <Card title="Calculadora binaria">
            <div className="flex flex-wrap gap-2">
              <input aria-label="Primer operando" className={`${field} w-32`} value={a} onChange={(e) => setA(e.target.value)} />
              <select aria-label="Operación" className={field} value={op} onChange={(e) => setOp(e.target.value)}>
                {['+', '−', '×', '÷', 'AND', 'OR', 'XOR'].map((o) => <option key={o}>{o}</option>)}
              </select>
              <input aria-label="Segundo operando" className={`${field} w-32`} value={b} onChange={(e) => setB(e.target.value)} />
            </div>
            <p className="font-mono">{x === null || y === null ? 'Escribe solo ceros y unos.' : calculate(x, op, y)}</p>
          </Card>
        </div>
      </div>
    </div>
  )
}

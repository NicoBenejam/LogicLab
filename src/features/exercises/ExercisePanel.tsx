import { create } from 'zustand'
import { GENERATORS, grade, starter, type Exercise, type Level, type Verdict } from '../../core/exercises/exercises'
import { toParts, toWires, useEditor } from '../../store/editor'
import { useProjects } from '../../store/projects'
import { button } from '../../ui/styles'

const useExercise = create<{ exercise?: Exercise; verdict?: Verdict; hints: number }>(() => ({ hints: 0 }))

function begin(level: Level) {
  const list = GENERATORS[level]
  const previous = useExercise.getState().exercise?.title
  const options = list.map((g) => g()).filter((e) => e.title !== previous)
  const exercise = options[Math.floor(Math.random() * options.length)] ?? list[0]!()
  useProjects.getState().addCircuit()
  useProjects.getState().renameCircuit(`Ejercicio: ${exercise.title}`)
  useEditor.getState().replace(starter(exercise), [])
  useExercise.setState({ exercise, verdict: undefined, hints: 0 })
}

export function ExercisePanel() {
  const { exercise, verdict, hints } = useExercise()
  const cell = 'border border-slate-700 px-2'
  return (
    <aside className="w-72 overflow-auto border-l border-slate-700 p-3">
      <h2 className="mb-2 font-semibold">Nuevo ejercicio</h2>
      <div className="flex gap-2">{(Object.keys(GENERATORS) as Level[]).map((l) => <button key={l} className={button} onClick={() => begin(l)}>{l}</button>)}</div>
      {!exercise ? <p className="mt-3 text-slate-400">Elige un nivel. Se abre en un circuito nuevo, sin tocar los tuyos.</p> : <>
        <h3 className="mt-4 font-semibold">{exercise.title}</h3>
        <p>{exercise.statement}</p>
        <p className="text-slate-400">A es el interruptor de arriba; los demás siguen hacia abajo.</p>
        {exercise.table && <table className="my-2 w-full text-center"><tbody>
          <tr>{[...'ABCD'.slice(0, exercise.vars), 'S1'].map((h) => <th key={h} className={cell}>{h}</th>)}</tr>
          {Array.from({ length: 2 ** exercise.vars }, (_, i) => {
            const bits = [...i.toString(2).padStart(exercise.vars, '0')].map(Number)
            return <tr key={i}>{[...bits, ...exercise.expected(bits)].map((b, k) => <td key={k} className={cell}>{b}</td>)}</tr>
          })}
        </tbody></table>}
        <div className="my-3 flex gap-2">
          <button className={button} onClick={() => { const s = useEditor.getState(); useExercise.setState({ verdict: grade(exercise, toParts(s.nodes), toWires(s.edges)) }) }}>Comprobar</button>
          <button className={button} disabled={hints >= exercise.hints.length} onClick={() => useExercise.setState({ hints: hints + 1 })}>Pista</button>
        </div>
        <ol className="list-decimal pl-5">{exercise.hints.slice(0, hints).map((h) => <li key={h}>{h}</li>)}</ol>
        {verdict && <div role="status" className={`mt-3 rounded border p-2 ${verdict.ok ? 'border-green-500' : 'border-amber-500'}`}>
          <p>{verdict.message}</p>
          {verdict.detail && <p className="mt-1">{verdict.detail}</p>}
          {!verdict.ok && <p className="mt-1 text-slate-400">Repasa: {exercise.concept}.</p>}
          {verdict.values && <button className={`${button} mt-2`} onClick={() => useEditor.getState().setValues((id) => verdict.values!.get(id))}>Ver este caso en el circuito</button>}
        </div>}
      </>}
    </aside>
  )
}

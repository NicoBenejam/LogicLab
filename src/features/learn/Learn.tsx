import { useState } from 'react'
import { demoCircuit } from '../../content/demo'
import { LESSONS, LEVELS, type Lesson } from '../../content/lessons'
import { useEditor } from '../../store/editor'
import { useProjects } from '../../store/projects'
import { button } from '../../ui/styles'

const KEY = 'logiclab-lecciones'
function load(): string[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[] } catch { return [] }
}

function LessonView({ lesson, onPass, close }: { lesson: Lesson; onPass: () => void; close: () => void }) {
  const [solved, setSolved] = useState(false)
  const [answers, setAnswers] = useState<number[]>([])
  const answer = (q: number, option: number) => {
    const next = [...answers]
    next[q] = option
    setAnswers(next)
    if (lesson.test.every((t, i) => next[i] === t[2])) onPass()
  }
  const openDemo = () => {
    const c = demoCircuit(lesson.demo!)
    useProjects.getState().addCircuit()
    useProjects.getState().renameCircuit(`Ejemplo: ${lesson.title}`)
    useEditor.getState().replace(c.parts, c.wires)
    close()
  }
  return (
    <article className="max-w-2xl space-y-4">
      <h2 className="text-xl font-semibold">{lesson.title}</h2>
      <p>{lesson.text}</p>
      <pre className="overflow-x-auto rounded bg-slate-800 p-3 font-mono">{lesson.visual}</pre>
      {lesson.demo && <button className={button} onClick={openDemo}>Probar el ejemplo en el lienzo</button>}
      <h3 className="font-semibold">Ejercicio</h3>
      <p>{lesson.exercise}</p>
      {solved ? <p className="rounded border border-slate-600 p-3">{lesson.solution}</p>
        : <button className={button} onClick={() => setSolved(true)}>Ver solución explicada</button>}
      <h3 className="font-semibold">Test</h3>
      {lesson.test.map(([question, options, correct, why], q) => (
        <div key={question}>
          <p className="mb-2">{question}</p>
          <div className="flex flex-wrap gap-2">{options.map((o, i) => (
            <button key={o} aria-pressed={answers[q] === i} className={`${button} ${answers[q] === i ? 'bg-slate-700' : ''}`} onClick={() => answer(q, i)}>{o}</button>
          ))}</div>
          {answers[q] !== undefined && <p role="status" className={answers[q] === correct ? 'text-green-400' : 'text-amber-400'}>
            {answers[q] === correct ? `Correcto. ${why}` : 'No es esa. Repasa la explicación e inténtalo de nuevo.'}
          </p>}
        </div>
      ))}
    </article>
  )
}

export function Learn({ open, close }: { open: boolean; close: () => void }) {
  const [current, setCurrent] = useState(0)
  const [done, setDone] = useState(load)
  const pass = (title: string) => {
    if (done.includes(title)) return
    const next = [...done, title]
    setDone(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* el progreso queda en memoria */ }
  }
  const lesson = LESSONS[current]!
  return (
    <div role="dialog" aria-label="Aprender" hidden={!open} className="fixed inset-0 z-20 overflow-auto bg-slate-900 p-4 text-sm text-slate-100">
      <div className="flex items-center gap-3"><button className={button} onClick={close}>Volver al editor</button>
        <span className="text-slate-400">{done.length} de {LESSONS.length} lecciones superadas</span></div>
      <div className="mt-4 grid gap-6 md:grid-cols-[16rem_1fr]">
        <nav>{LEVELS.map((name, i) => (
          <section key={name}>
            <h3 className="mt-3 mb-1 text-slate-400">Nivel {i + 1}: {name}</h3>
            {LESSONS.map((l, k) => l.level === i + 1 && (
              <button key={l.title} className={`block w-full rounded px-2 py-1 text-left hover:bg-slate-800 ${k === current ? 'bg-slate-700' : ''}`}
                onClick={() => setCurrent(k)}>{done.includes(l.title) ? '✓ ' : ''}{l.title}</button>
            ))}
          </section>
        ))}</nav>
        <LessonView key={lesson.title} lesson={lesson} onPass={() => pass(lesson.title)} close={close} />
      </div>
    </div>
  )
}

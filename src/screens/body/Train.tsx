// Training: start a workout from a routine, log sets/reps/weight and cardio,
// see records and history, and the cost per workout.
import { useState } from 'react'
import { Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { BODY_XP, cancelWorkout, deleteWorkout, finishWorkout, removeRoutine, saveRoutine, setGymMonthly, startWorkout, updateActive } from '../../state/bodyActions'
import { BUILT_IN_ROUTINES, EXERCISES, cardioMinutes, costPerWorkout, kindOf, lastTime, newEntry, newRecords, personalRecords, volume, doneSets } from '../../game/body'
import { cleanWorkout } from '../../state/bodyActions'
import { addDays, monthOf } from '../../game/dates'
import { money, shortDate } from '../../game/money'
import type { Routine, Workout, WorkoutEntry } from '../../game/types'
import { DateField, Line, NumField } from '../money/shared'
import { END, Mini, STR } from './shared'

function entrySummary(e: WorkoutEntry): string {
  if (e.kind === 'cardio') return `${e.minutes} min${e.distance ? ` · ${e.distance} mi` : ''}`
  const sets = doneSets(e)
  const top = Math.max(0, ...sets.map((s) => s.weight))
  return `${sets.length} sets${top ? ` · top ${top} lb` : ''}`
}

/** The workout being logged right now. Every change is saved as you type. */
function ActiveWorkout({ w }: { w: Workout }) {
  const { state, today, update } = useGame()
  const [adding, setAdding] = useState('')
  const [routineName, setRoutineName] = useState('')
  const [asRoutine, setAsRoutine] = useState(false)
  const set = (patch: Partial<Workout>) => update((s) => updateActive(s, { ...w, ...patch }))
  const setEntry = (i: number, e: WorkoutEntry) => set({ entries: w.entries.map((x, j) => (j === i ? e : x)) })
  const records = newRecords(cleanWorkout(w), state.body.workouts)

  const addExercise = () => {
    if (!adding.trim()) return
    const last = lastTime(state.body.workouts, adding)
    const base = last ? { ...structuredClone(last), exercise: adding.trim() } : newEntry(adding.trim())
    const e = { ...base, sets: base.sets.map((x) => ({ ...x, done: false })) }
    set({ entries: [...w.entries, e] })
    setAdding('')
  }

  const finish = () => {
    if (asRoutine && routineName.trim()) update((s) => saveRoutine(s, { name: routineName, entries: cleanWorkout(w).entries }))
    update((s) => finishWorkout(s, today))
  }

  return (
    <div className="stack">
      <Panel hero title="Workout in progress" aside={w.date === today ? 'TODAY' : shortDate(w.date).toUpperCase()}>
        <div className="row">
          <div className="field">
            <label>Name</label>
            <input value={w.name} onChange={(e) => set({ name: e.target.value })} />
          </div>
          <DateField label="Date" value={w.date} onChange={(date) => set({ date })} />
        </div>
        {records.length > 0 && (
          <p className="mono" style={{ margin: '0 0 6px', color: STR, fontSize: '0.75rem', letterSpacing: '0.12em' }}>
            NEW RECORD: {records.map((r) => r.toUpperCase()).join(', ')}
          </p>
        )}
        <p className="hint" style={{ margin: 0 }}>Tap the set number to tick it off as you go. Unticked sets are dropped when you finish.</p>
      </Panel>

      {w.entries.map((e, i) => {
        const last = lastTime(state.body.workouts, e.exercise)
        return (
          <Panel
            key={i}
            title={<span style={{ color: e.kind === 'cardio' ? END : STR }}>{e.exercise}</span>}
            aside={
              <button className="link-btn" style={{ padding: 0 }} onClick={() => set({ entries: w.entries.filter((_, j) => j !== i) })}>
                REMOVE
              </button>
            }
          >
            {last && <p className="hint" style={{ margin: '-6px 0 8px' }}>Last time: {entrySummary(last)}</p>}
            {e.kind === 'strength' ? (
              <>
                <div className="set-row head mono">
                  <span>SET</span>
                  <span>LB</span>
                  <span>REPS</span>
                  <span />
                </div>
                {e.sets.map((x, k) => (
                  <div key={k} className={`set-row ${x.done ? 'done' : ''}`}>
                    <button
                      className="set-tick mono"
                      aria-pressed={!!x.done}
                      aria-label={`Set ${k + 1} done`}
                      onClick={() => setEntry(i, { ...e, sets: e.sets.map((y, m) => (m === k ? { ...y, done: !y.done } : y)) })}
                    >
                      {x.done ? '✓' : k + 1}
                    </button>
                    <Mini label="lb" step={2.5} value={x.weight} onChange={(n) => setEntry(i, { ...e, sets: e.sets.map((y, m) => (m === k ? { ...y, weight: n } : y)) })} />
                    <Mini label="reps" value={x.reps} onChange={(n) => setEntry(i, { ...e, sets: e.sets.map((y, m) => (m === k ? { ...y, reps: Math.round(n) } : y)) })} />
                    <button className="chip" aria-label="Remove set" onClick={() => setEntry(i, { ...e, sets: e.sets.filter((_, m) => m !== k) })}>
                      ✕
                    </button>
                  </div>
                ))}
                <button
                  className="btn ghost block"
                  style={{ marginTop: 8 }}
                  onClick={() => setEntry(i, { ...e, sets: [...e.sets, { ...(e.sets.at(-1) ?? { weight: 0, reps: 10 }), done: false }] })}
                >
                  + Set
                </button>
              </>
            ) : (
              <div className="row">
                <NumField label="Minutes" step={1} value={e.minutes} onChange={(n) => setEntry(i, { ...e, minutes: n })} />
                <NumField label="Distance" suffix="mi" value={e.distance} onChange={(n) => setEntry(i, { ...e, distance: n })} />
              </div>
            )}
          </Panel>
        )
      })}

      <Panel title="Add exercise">
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <div className="field" style={{ flex: 2 }}>
            <label>Exercise</label>
            <input list="exercise-list" value={adding} onChange={(e) => setAdding(e.target.value)} placeholder="e.g. Bench press, Run" />
            <datalist id="exercise-list">
              {EXERCISES.map((x) => (
                <option key={x.name} value={x.name} />
              ))}
            </datalist>
          </div>
          <button className="btn" style={{ marginBottom: 14 }} disabled={!adding.trim()} onClick={addExercise}>
            Add
          </button>
        </div>
        {adding.trim() && <p className="hint" style={{ marginTop: -6 }}>{kindOf(adding) === 'cardio' ? 'Cardio: minutes and distance.' : 'Strength: sets, weight and reps.'}</p>}
      </Panel>

      <Panel title="Finish">
        <div className="row">
          <NumField label="Session length" suffix="min" step={1} value={w.minutes} onChange={(minutes) => set({ minutes })} />
          <NumField label="Extra cost" suffix="$" value={w.cost} onChange={(cost) => set({ cost })} />
        </div>
        <label className="check">
          <input type="checkbox" checked={asRoutine} onChange={(e) => setAsRoutine(e.target.checked)} /> Save as a routine
        </label>
        {asRoutine && (
          <div className="field">
            <label>Routine name</label>
            <input value={routineName} onChange={(e) => setRoutineName(e.target.value)} placeholder="e.g. Upper A" />
          </div>
        )}
        <div className="row">
          <button className="btn ghost" onClick={() => update(cancelWorkout)}>
            Discard
          </button>
          <button className="btn" onClick={finish}>
            Finish workout
          </button>
        </div>
        <p className="hint" style={{ marginBottom: 0 }}>
          Lifting pays +{BODY_XP.lift} STR, cardio +{BODY_XP.cardio} END (once a day each), and every new record +{BODY_XP.record} STR.
        </p>
      </Panel>
    </div>
  )
}

function RoutineCard({ r, onStart }: { r: Routine; onStart: () => void }) {
  const { update } = useGame()
  return (
    <div className="money-row">
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600 }}>{r.name}</div>
        <span className="hint">{r.entries.map((e) => e.exercise).join(', ')}</span>
      </div>
      {!r.builtIn && (
        <button className="chip" aria-label={`Delete ${r.name}`} onClick={() => update((s) => removeRoutine(s, r.id))}>
          ✕
        </button>
      )}
      <button className="btn" style={{ flex: 'none', padding: '8px 14px' }} onClick={onStart}>
        Start
      </button>
    </div>
  )
}

function History() {
  const { state, update } = useGame()
  const [open, setOpen] = useState<string | null>(null)
  const list = [...state.body.workouts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15)
  if (list.length === 0) return null
  return (
    <Panel title="History" aside={`${state.body.workouts.length} TOTAL`}>
      {list.map((w) => (
        <div key={w.id} style={{ borderBottom: '1px solid var(--line)' }}>
          <button className="tap-panel" style={{ padding: '8px 0' }} onClick={() => setOpen(open === w.id ? null : w.id)}>
            <div className="money-line" style={{ border: 0, padding: 0 }}>
              <span style={{ color: 'var(--text-strong)' }}>{w.name}</span>
              <span className="mono">{shortDate(w.date)}</span>
            </div>
            <span className="hint">
              {w.entries.length} exercises
              {volume(w) ? ` · ${volume(w).toLocaleString()} lb moved` : ''}
              {cardioMinutes(w) ? ` · ${cardioMinutes(w)} min cardio` : ''}
            </span>
          </button>
          {open === w.id && (
            <div style={{ paddingBottom: 10 }}>
              {w.entries.map((e, i) => (
                <Line key={i} sub label={e.exercise} value={e.kind === 'strength' ? e.sets.map((s) => `${s.weight || 'BW'}×${s.reps}`).join('  ') : entrySummary(e)} />
              ))}
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn ghost" onClick={() => update((s) => saveRoutine(s, { name: w.name, entries: w.entries }))}>
                  Save as routine
                </button>
                <button className="btn danger" onClick={() => update((s) => deleteWorkout(s, w.id))}>
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </Panel>
  )
}

export function TrainTab() {
  const { state, today, update } = useGame()
  const body = state.body
  if (body.active) return <ActiveWorkout w={body.active} />

  const week = body.workouts.filter((w) => w.date > addDays(today, -7))
  const records = Object.values(personalRecords(body.workouts)).sort((a, b) => b.e1rm - a.e1rm).slice(0, 8)
  const cost = costPerWorkout(body, monthOf(today))
  const start = (r?: Routine) => {
    update((s) => startWorkout(s, today, r))
    window.scrollTo(0, 0)
  }

  return (
    <div className="stack">
      <Panel hero title="Start training" aside={`${week.length} THIS WEEK`}>
        <button className="btn block" onClick={() => start()}>
          Blank workout
        </button>
        <p className="hint" style={{ marginBottom: 0 }}>Or start from a routine below. Weights fill in from your last session.</p>
      </Panel>

      {body.routines.length > 0 && (
        <Panel title="My routines">
          {body.routines.map((r) => (
            <RoutineCard key={r.id} r={r} onStart={() => start(r)} />
          ))}
        </Panel>
      )}
      <Panel title="Routines library">
        {BUILT_IN_ROUTINES.map((r) => (
          <RoutineCard key={r.id} r={r} onStart={() => start(r)} />
        ))}
      </Panel>

      {records.length > 0 && (
        <Panel title="Records" aside="EST. 1-REP MAX">
          {records.map((r) => (
            <Line key={r.exercise} label={r.exercise} value={`${r.weight} × ${r.reps} · ${r.e1rm} lb`} color={STR} />
          ))}
        </Panel>
      )}

      <History />

      <Panel title="Cost per workout" aside={`${cost.count} THIS MONTH`}>
        <NumField label="Gym membership" suffix="$ / month" value={body.gymMonthly} onChange={(n) => update((s) => setGymMonthly(s, n))} />
        <Line strong label="This month" value={cost.count ? `${money(cost.perWorkout)} per workout` : 'No workouts yet'} color="var(--stat-wlt)" />
        <p className="hint" style={{ marginBottom: 0 }}>The more you go, the cheaper each session gets. Day passes and class fees count too.</p>
      </Panel>
    </div>
  )
}

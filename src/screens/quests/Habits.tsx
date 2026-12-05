// QUESTS › Habits: daily habits to build or quit, with streaks and a 7-day grid.
import { useState } from 'react'
import { Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { addHabit, editHabit, HABIT_DAILY_CAP, HABIT_MILESTONES, HABIT_XP, habitXpOn, removeHabit, toggleHabit } from '../../state/habitActions'
import { bestHabitStreak, completionRate, EVERY_DAY, HABIT_IDEAS, habitStreak, habitsFor, isDone, scheduleText, weekGrid } from '../../game/habits'
import { STATS, STAT_KEYS } from '../../game/stats'
import { parseKey } from '../../game/dates'
import { DayPicker } from '../Reminders'
import { XpToast } from '../body/shared'
import type { Habit, HabitKind, StatKey } from '../../game/types'

function HabitCard({ h }: { h: Habit }) {
  const { state, today, update } = useGame()
  const [editing, setEditing] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const streak = habitStreak(state.habits, h, today)
  const rate = completionRate(state.habits, h, today)
  const scheduled = habitsFor(state.habits, today).some((x) => x.id === h.id)
  const done = isDone(state.habits, h.id, today)
  const color = STATS[h.stat].color

  return (
    <div className={`habit ${done ? 'done' : ''}`} style={{ ['--c' as string]: color }}>
      <div className="habit-head">
        <button
          className="habit-check"
          aria-pressed={done}
          aria-label={`${done ? 'Untick' : 'Tick'} ${h.name}`}
          disabled={!scheduled}
          onClick={() => update((s) => toggleHabit(s, today, h.id))}
        >
          {done ? '✓' : ''}
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="habit-name">
            {h.kind === 'quit' && <span className="hint">Quit · </span>}
            {h.name}
          </div>
          <span className="hint">
            <span style={{ color }}>{h.stat}</span> · {scheduleText(h.days)}
            {!scheduled && ' · not today'}
          </span>
        </div>
        <div className="habit-streak mono" title="Current streak">
          {streak}
          <span className="hint">d</span>
        </div>
      </div>
      <div className="habit-grid" aria-label="Last 7 days">
        {weekGrid(state.habits, h, today).map(({ date, cell }) => (
          <button
            key={date}
            className={`habit-cell ${cell}`}
            disabled={cell === 'off'}
            aria-label={`${date}: ${cell}`}
            onClick={() => update((s) => toggleHabit(s, today, h.id, date))}
          >
            <span>{'SMTWTFS'[parseKey(date).getDay()]}</span>
          </button>
        ))}
      </div>
      <div className="habit-foot">
        <span className="hint">
          Best {bestHabitStreak(state.habits, h, today)}d{rate !== null ? ` · ${Math.round(rate * 100)}% last 30 days` : ''}
        </span>
        <button className="link-btn" style={{ padding: 0 }} onClick={() => setEditing(!editing)}>
          {editing ? 'DONE' : 'EDIT'}
        </button>
      </div>
      {editing && (
        <div className="habit-edit">
          <div className="field">
            <label>Name</label>
            <input defaultValue={h.name} onBlur={(e) => e.target.value.trim() && update((s) => editHabit(s, h.id, { name: e.target.value.trim() }))} />
          </div>
          <DayPicker days={h.days} onChange={(days) => update((s) => editHabit(s, h.id, { days }))} />
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn ghost" onClick={() => update((s) => editHabit(s, h.id, { archived: !h.archived }))}>
              {h.archived ? 'Bring back' : 'Archive'}
            </button>
            <button className={`btn ${confirm ? 'danger' : 'ghost'}`} onClick={() => (confirm ? update((s) => removeHabit(s, h.id)) : setConfirm(true))}>
              {confirm ? 'Tap again to delete' : 'Delete'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function AddHabit() {
  const { state, today, update } = useGame()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<HabitKind>('build')
  const [stat, setStat] = useState<StatKey>('DIS')
  const [days, setDays] = useState<number[]>(EVERY_DAY)
  const ideas = HABIT_IDEAS.filter((i) => !state.habits.list.some((h) => h.name.toLowerCase() === i.name.toLowerCase()))

  const save = () => {
    update((s) => addHabit(s, today, { name, kind, stat, days }))
    setName('')
  }

  return (
    <Panel title="New habit">
      <div className="field">
        <label>Habit</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === 'build' ? 'e.g. Stretch for 5 minutes' : 'e.g. No energy drinks'} />
      </div>
      <div className="chips" style={{ marginBottom: 12 }}>
        <button className={`chip ${kind === 'build' ? 'on' : ''}`} onClick={() => setKind('build')}>
          Build it
        </button>
        <button className={`chip ${kind === 'quit' ? 'on' : ''}`} onClick={() => setKind('quit')}>
          Quit it
        </button>
      </div>
      <p className="label">Feeds</p>
      <div className="chips" style={{ marginBottom: 12 }}>
        {STAT_KEYS.map((k) => (
          <button key={k} className={`chip ${stat === k ? 'on' : ''}`} style={stat === k ? { borderColor: STATS[k].color, color: STATS[k].color } : undefined} onClick={() => setStat(k)}>
            {k}
          </button>
        ))}
      </div>
      <p className="label">Days</p>
      <DayPicker days={days} onChange={setDays} />
      <button className="btn block" style={{ marginTop: 12 }} disabled={!name.trim() || !days.length} onClick={save}>
        Add habit
      </button>
      {ideas.length > 0 && (
        <>
          <p className="label" style={{ marginTop: 16 }}>
            Quick add
          </p>
          <div className="chips">
            {ideas.map((i) => (
              <button key={i.name} className="chip" onClick={() => update((s) => addHabit(s, today, { ...i, days: EVERY_DAY }))}>
                + {i.name}
              </button>
            ))}
          </div>
        </>
      )}
    </Panel>
  )
}

export function HabitsSection() {
  const { state, today } = useGame()
  const [showArchived, setShowArchived] = useState(false)
  const active = state.habits.list.filter((h) => !h.archived)
  const archived = state.habits.list.filter((h) => h.archived)
  const due = habitsFor(state.habits, today)
  const done = due.filter((h) => isDone(state.habits, h.id, today)).length

  return (
    <>
      <Panel hero title="Habit tracker" aside={`TODAY ${done} / ${due.length}`}>
        <p className="hint" style={{ marginTop: 0 }}>
          Small things, every day. Each tick pays +{HABIT_XP} XP to its stat (up to {HABIT_DAILY_CAP} a day, {habitXpOn(state.habits, today)} so far), and
          streaks of {HABIT_MILESTONES.map(([d]) => d).join(', ')} days pay a bonus. Habits never bring penalties. Tap a day in the grid to fix a day you forgot.
        </p>
        {active.length === 0 && <p style={{ marginBottom: 0 }}>No habits yet. Add one below, or pick a quick-add idea.</p>}
      </Panel>
      {active.map((h) => (
        <HabitCard key={h.id} h={h} />
      ))}
      <AddHabit />
      {archived.length > 0 && (
        <Panel
          title="Archived"
          aside={
            <button className="link-btn" style={{ padding: 0 }} onClick={() => setShowArchived(!showArchived)}>
              {showArchived ? 'HIDE' : `SHOW ${archived.length}`}
            </button>
          }
        >
          {showArchived ? archived.map((h) => <HabitCard key={h.id} h={h} />) : <p className="hint" style={{ margin: 0 }}>History is kept. Bring one back any time.</p>}
        </Panel>
      )}
      <XpToast />
    </>
  )
}

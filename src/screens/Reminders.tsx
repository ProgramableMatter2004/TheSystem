// Settings (gear) › Reminders: your own reminders, the System's built-in nudges, and the backup reminder.
//
// iPhone web apps can't pop up a notification at a set time on their own, so reminders show
// on STATUS when you open the app. "Add to Calendar" puts one in the iPhone Calendar, which
// does alert you on time.
import { useState } from 'react'
import { Panel } from '../components/ui'
import { useGame } from '../state/GameContext'
import { addReminder, editReminder, removeReminder, setBackupEvery, setBuiltIn } from '../state/reminderActions'
import { BUILT_IN_LABELS, icsFor, timeText } from '../game/reminders'
import { DAY_LETTERS, EVERY_DAY, scheduleText } from '../game/habits'
import { downloadFile } from '../state/backup'
import type { BuiltInReminder, Reminder } from '../game/types'

/** S M T W T F S toggles. */
export function DayPicker({ days, onChange }: { days: number[]; onChange: (d: number[]) => void }) {
  return (
    <div className="day-picker">
      {DAY_LETTERS.map((l, i) => (
        <button
          key={i}
          className={`chip ${days.includes(i) ? 'on' : ''}`}
          aria-pressed={days.includes(i)}
          aria-label={['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i]}
          onClick={() => onChange(days.includes(i) ? days.filter((x) => x !== i) : [...days, i].sort())}
        >
          {l}
        </button>
      ))}
    </div>
  )
}

function addToCalendar(r: Reminder, today: string) {
  const name = r.title.replace(/[^\w -]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'reminder'
  downloadFile(new File([icsFor(r, today)], `${name}.ics`, { type: 'text/calendar' }))
}

export function RemindersPanel() {
  const { state, today, update } = useGame()
  const r = state.reminders
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('08:00')
  const [days, setDays] = useState<number[]>(EVERY_DAY)

  const save = () => {
    update((s) => addReminder(s, { title, time, days }))
    setTitle('')
  }

  return (
    <Panel title="Reminders">
      <p className="hint" style={{ marginTop: 0 }}>
        Due reminders show at the top of STATUS whenever you open the app. An iPhone Home Screen app can't buzz you on
        its own at a set time, so for a real alarm tap <b>Add to Calendar</b> and your Calendar will alert you.
      </p>

      {r.list.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          {r.list.map((rem) => (
            <div key={rem.id} className="money-row">
              <label className="check" style={{ flex: 1, minWidth: 0, margin: 0 }}>
                <input type="checkbox" checked={rem.on} onChange={(e) => update((s) => editReminder(s, rem.id, { on: e.target.checked }))} />
                <span>
                  {rem.title}
                  <span className="hint" style={{ display: 'block' }}>
                    {timeText(rem.time)} · {scheduleText(rem.days)}
                  </span>
                </span>
              </label>
              <button className="chip" onClick={() => addToCalendar(rem, today)}>
                Add to Calendar
              </button>
              <button className="chip" aria-label={`Delete ${rem.title}`} onClick={() => update((s) => removeReminder(s, rem.id))}>
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="field">
        <label>New reminder</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Take vitamins" />
      </div>
      <div className="field">
        <label>Time</label>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </div>
      <DayPicker days={days} onChange={setDays} />
      <button className="btn block" style={{ marginTop: 12 }} disabled={!title.trim() || !days.length || !time} onClick={save}>
        Add reminder
      </button>

      <p className="label" style={{ marginTop: 18 }}>
        System nudges
      </p>
      {(Object.keys(BUILT_IN_LABELS) as BuiltInReminder[]).map((k) => (
        <label key={k} className="check">
          <input type="checkbox" checked={r.builtIn[k]} onChange={(e) => update((s) => setBuiltIn(s, k, e.target.checked))} /> {BUILT_IN_LABELS[k]}
        </label>
      ))}
      <div className="field" style={{ marginTop: 10 }}>
        <label>Backup reminder</label>
        <div className="chips">
          {[3, 7, 14, 30].map((n) => (
            <button key={n} className={`chip ${r.backupEvery === n ? 'on' : ''}`} onClick={() => update((s) => setBackupEvery(s, n))}>
              Every {n} days
            </button>
          ))}
        </div>
      </div>
    </Panel>
  )
}

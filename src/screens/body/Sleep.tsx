// Sleep: one-tap bed/wake or log times, compare to the healthy range for your age,
// a sleep score, and weekly sleep debt.
import { useState } from 'react'
import { Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { cancelSleep, logSleep, removeSleep, scoreFor, setSleepTargets, sleepNeedFor, startSleep, wakeUp, BODY_XP } from '../../state/bodyActions'
import { fromMinutes, hoursText, sleepDebt, sleepRange, toMinutes } from '../../game/body'
import { addDays, parseKey } from '../../game/dates'
import { shortDate } from '../../game/money'
import { DateField, Line } from '../money/shared'
import { VIT } from './shared'

function scoreColor(score: number): string {
  if (score >= 80) return 'var(--ok)'
  if (score >= 60) return 'var(--gold)'
  return 'var(--danger)'
}

/** 12-hour clock for people: '22:30' -> '10:30 PM'. */
function clock(t: string): string {
  const m = toMinutes(t)
  const h = Math.floor(m / 60)
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

function Tonight() {
  const { state, today, update } = useGame()
  const b = state.body
  const night = b.sleep.find((x) => x.date === today)
  const need = sleepNeedFor(state, today)
  const range = sleepRange(state.profile?.age ?? 30)

  if (b.sleepStarted) {
    const since = new Date(b.sleepStarted)
    return (
      <Panel hero title="Sleeping" aside={`SINCE ${clock(fromMinutes(since.getHours() * 60 + since.getMinutes()))}`}>
        <p style={{ marginTop: 0 }}>Good night. Tap when you wake up and the System logs the night.</p>
        <button className="btn block" onClick={() => update((s) => wakeUp(s, today, new Date()))}>
          I'm up
        </button>
        <button className="link-btn" onClick={() => update(cancelSleep)}>
          CANCEL
        </button>
      </Panel>
    )
  }

  return (
    <Panel hero title="Last night" aside={`NEED ${hoursText(need)}`}>
      {night ? (
        <>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <div className="big-money" style={{ color: VIT }}>
              {hoursText(night.hours)}
            </div>
            <div className="mono" style={{ color: scoreColor(scoreFor(state, night)), fontSize: '1.4rem' }}>
              {scoreFor(state, night)}
              <span className="hint" style={{ fontSize: '0.7rem' }}> / 100</span>
            </div>
          </div>
          <span className="hint">
            {clock(night.bed)} to {clock(night.wake)}.{' '}
            {night.hours < range.low ? 'Short night: an earlier bedtime quest is on today\'s list.' : night.hours >= need ? 'Fully charged.' : 'In range, a little under your target.'}
          </span>
        </>
      ) : (
        <p className="hint" style={{ marginTop: 0 }}>Not logged yet. Use the one-tap button at bedtime, or log last night below.</p>
      )}
      <button className="btn block" style={{ marginTop: 12 }} onClick={() => update((s) => startSleep(s, new Date()))}>
        Going to bed
      </button>
      <p className="hint" style={{ marginBottom: 0 }}>
        Healthy range for your age: {range.low}-{range.high} h. Your target goes up 30 min after hard training and while bulking.
      </p>
    </Panel>
  )
}

function LogNight() {
  const { state, today, update } = useGame()
  const [date, setDate] = useState(today)
  const [bed, setBed] = useState(state.body.targetBed)
  const [wake, setWake] = useState(state.body.targetWake)
  return (
    <Panel title="Log a night">
      <DateField label="Morning you woke up" value={date} onChange={setDate} />
      <div className="row">
        <div className="field">
          <label>Bedtime</label>
          <input type="time" value={bed} onChange={(e) => e.target.value && setBed(e.target.value)} />
        </div>
        <div className="field">
          <label>Woke up</label>
          <input type="time" value={wake} onChange={(e) => e.target.value && setWake(e.target.value)} />
        </div>
      </div>
      <button className="btn block" onClick={() => update((s) => logSleep(s, today, { date, bed, wake }))}>
        Save night
      </button>
      <p className="hint" style={{ marginBottom: 0 }}>Each night pays +{BODY_XP.sleepBase} VIT plus up to +10 more from your sleep score.</p>
    </Panel>
  )
}

function Week() {
  const { state, today, update } = useGame()
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const debt = sleepDebt(state.body.sleep, today, (d) => sleepNeedFor(state, d))
  const max = 10
  return (
    <Panel title="This week" aside={debt > 0 ? <span style={{ color: debt >= 5 ? 'var(--danger)' : 'var(--gold)' }}>DEBT {hoursText(debt)}</span> : 'NO SLEEP DEBT'}>
      <div className="sleep-bars">
        {days.map((d) => {
          const n = state.body.sleep.find((x) => x.date === d)
          const need = sleepNeedFor(state, d)
          return (
            <div key={d} className="sleep-col">
              <div className="sleep-track">
                <span className="sleep-need" style={{ bottom: `${(need / max) * 100}%` }} />
                {n && <span className="sleep-fill" style={{ height: `${Math.min(1, n.hours / max) * 100}%`, background: n.hours >= need ? VIT : n.hours >= need - 1 ? 'var(--gold)' : 'var(--danger)' }} />}
              </div>
              <span className="mono">{n ? n.hours.toFixed(1) : '-'}</span>
              <span className="mono hint">{parseKey(d).toLocaleDateString('en-US', { weekday: 'narrow' })}</span>
            </div>
          )
        })}
      </div>
      <p className="hint">Sleep debt is how far short of your target you've been over the last 7 nights. Pay it back with earlier nights, not one long lie-in.</p>
      <div className="row">
        <div className="field">
          <label>Target bedtime</label>
          <input type="time" value={state.body.targetBed} onChange={(e) => e.target.value && update((s) => setSleepTargets(s, { targetBed: e.target.value }))} />
        </div>
        <div className="field">
          <label>Target wake</label>
          <input type="time" value={state.body.targetWake} onChange={(e) => e.target.value && update((s) => setSleepTargets(s, { targetWake: e.target.value }))} />
        </div>
      </div>
      <p className="hint" style={{ margin: 0 }}>Your score counts going to bed within 30 minutes of your target bedtime.</p>
    </Panel>
  )
}

function Recent() {
  const { state, update } = useGame()
  const list = [...state.body.sleep].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10)
  if (!list.length) return null
  return (
    <Panel title="Recent nights">
      {list.map((n) => (
        <div key={n.date} className="money-row">
          <div style={{ flex: 1 }}>
            <Line label={shortDate(n.date)} value={`${hoursText(n.hours)} · ${scoreFor(state, n)}`} color={scoreColor(scoreFor(state, n))} />
          </div>
          <button className="chip" aria-label="Delete night" onClick={() => update((s) => removeSleep(s, n.date))}>
            ✕
          </button>
        </div>
      ))}
    </Panel>
  )
}

export function SleepTab() {
  return (
    <div className="stack">
      <Tonight />
      <Week />
      <LogNight />
      <Recent />
    </div>
  )
}

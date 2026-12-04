// Weekly recap: XP, stats, quests, mood patterns, plus this week's goal.
import { useState } from 'react'
import { Bar, Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { GOAL_OPTIONS, GOAL_REWARD, goalProgress, setWeeklyGoal, weekStart, weeklyRecap, type Recap } from '../../game/adventure'
import { STATS, STAT_KEYS } from '../../game/stats'
import { MOOD_LABELS } from '../../game/daily'
import { addDays } from '../../game/dates'
import { money } from '../../game/money'
import { hoursText } from '../../game/body'
import type { Mood } from '../../game/types'

const range = (week: string) => `${week.slice(5).replace('-', '/')} – ${addDays(week, 6).slice(5).replace('-', '/')}`

function GoalPanel() {
  const { state, today, update } = useGame()
  const week = weekStart(today)
  const goal = state.adventure.goals[week]
  const opt = goal && GOAL_OPTIONS.find((o) => o.kind === goal.kind)
  const n = goal ? goalProgress(state, week, goal) : 0
  const [changing, setChanging] = useState(false)
  return (
    <Panel hero title="This week's goal" aside={`+${GOAL_REWARD.gold} GOLD`}>
      {goal && opt && (
        <>
          <div className="money-line strong">
            <span>{opt.label(goal.target)}</span>
            <span className="mono" style={{ color: goal.result === 'won' ? 'var(--ok)' : undefined }}>
              {goal.result === 'won' ? 'DONE' : `${Math.min(n, goal.target)} / ${goal.target}`}
            </span>
          </div>
          <Bar value={n / goal.target} />
        </>
      )}
      {goal && !goal.result && !changing && (
        <button className="link-btn" onClick={() => setChanging(true)}>
          CHANGE GOAL
        </button>
      )}
      {!goal?.result && (!goal || changing) && (
        <>
          <p className="hint">Pick one goal for this week (Monday to Sunday).</p>
          {GOAL_OPTIONS.map((o) => (
            <div key={o.kind} className="chips" style={{ marginBottom: 8 }}>
              {o.targets.map((t) => (
                <button key={t} className={`chip ${goal?.kind === o.kind && goal.target === t ? 'on' : ''}`} onClick={() => {
                    update((s) => setWeeklyGoal(s, today, o.kind, t))
                    setChanging(false)
                  }}>
                  {o.label(t)}
                </button>
              ))}
            </div>
          ))}
        </>
      )}
    </Panel>
  )
}

function RecapPanel({ r, title }: { r: Recap; title: string }) {
  const max = Math.max(1, ...STAT_KEYS.map((k) => r.statXp[k]))
  const moodMax = Math.max(1, ...r.moods)
  const anyStat = STAT_KEYS.some((k) => r.statXp[k] > 0)
  return (
    <Panel title={title} aside={range(r.week)}>
      <div className="recap-big">
        <div>
          <b>{r.xp.toLocaleString()}</b>
          <span className="label">XP</span>
        </div>
        <div>
          <b>{r.daysCleared}</b>
          <span className="label">Days cleared</span>
        </div>
        <div>
          <b>{r.questsDone}</b>
          <span className="label">Quests</span>
        </div>
      </div>
      {anyStat && (
        <>
          <p className="label">XP by stat</p>
          {STAT_KEYS.map((k) => (
            <div key={k} className="recap-stat">
              <span className="mono" style={{ color: STATS[k].color }}>
                {k}
              </span>
              <Bar value={r.statXp[k] / max} color={STATS[k].color} />
              <span className="mono hint">{r.statXp[k]}</span>
            </div>
          ))}
        </>
      )}
      <p className="label" style={{ marginTop: 14 }}>
        Mood
      </p>
      {r.avgMood === null ? (
        <p className="hint">No check-ins this week.</p>
      ) : (
        <>
          <div className="mood-bars">
            {r.moods.map((n, i) => (
              <div key={i}>
                <span style={{ height: `${(n / moodMax) * 100}%` }} />
                <em>{MOOD_LABELS[(i + 1) as Mood]}</em>
              </div>
            ))}
          </div>
          <p className="hint">
            Average: <b>{MOOD_LABELS[Math.round(r.avgMood) as Mood]}</b> over {r.checkins} check-ins.
            {r.topTags.length > 0 && <> Most common: {r.topTags.join(', ').toLowerCase()}.</>}
          </p>
        </>
      )}
      <div className="money-line">
        <span>Workouts</span>
        <span className="mono">{r.workouts}</span>
      </div>
      <div className="money-line">
        <span>Average sleep</span>
        <span className="mono">{r.avgSleep === null ? '-' : hoursText(r.avgSleep)}</span>
      </div>
      <div className="money-line">
        <span>Spent</span>
        <span className="mono">{money(r.spent)}</span>
      </div>
      <div className="money-line">
        <span>Encounters</span>
        <span className="mono">{r.encounters}</span>
      </div>
    </Panel>
  )
}

export function RecapSection() {
  const { state, today } = useGame()
  const week = weekStart(today)
  const lastWeek = addDays(week, -7)
  const last = weeklyRecap(state, lastWeek)
  const lastGoal = state.adventure.goals[lastWeek]
  return (
    <>
      <GoalPanel />
      <RecapPanel r={weeklyRecap(state, week)} title="This week so far" />
      {(last.checkins > 0 || last.xp > 0) && <RecapPanel r={last} title="Last week" />}
      {lastGoal && (
        <p className="hint" style={{ textAlign: 'center' }}>
          Last week's goal: {lastGoal.result === 'won' ? 'reached ✓' : 'missed'}
        </p>
      )}
    </>
  )
}

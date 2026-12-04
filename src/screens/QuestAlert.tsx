// The full-screen "new daily quest" notice shown right after the morning check-in.
import { Panel } from '../components/ui'
import { useGame } from '../state/GameContext'
import { DAILY_CLEAR_XP, questAward } from '../state/actions'
import { MOOD_LABELS, xpMultiplier } from '../game/daily'
import { STATS } from '../game/stats'
import type { QuestInstance } from '../game/types'

/** The day's quest gets a name that fits how the Player is doing. */
function questName(mood: number | null, condition: string): string {
  if (condition === 'sick') return 'Rest and Recover'
  if (condition === 'rest') return 'Restore the Vessel'
  if (condition === 'injured') return 'Adapt and Endure'
  if (mood !== null && mood <= 2) return 'Steady the Mind'
  if (mood === 5) return 'Break the Limit'
  return 'Forge the Vessel'
}

const CONDITION_LABEL = { normal: 'Ready', rest: 'Rest day', sick: 'Recovery', injured: 'Injured' }

function Row({ q }: { q: QuestInstance }) {
  return (
    <div className="alert-row">
      <span>{q.title}</span>
      <span className="mono" style={{ color: q.kind === 'penalty' ? 'var(--danger)' : STATS[q.stats[0]].color }}>
        [ {q.stats[0]} ]
      </span>
    </div>
  )
}

export function QuestAlert({ onAccept }: { onAccept: () => void }) {
  const { state, today } = useGame()
  const day = state.days[today]
  if (!day) return null
  const mult = xpMultiplier(day.condition)
  const reward = day.quests.reduce((sum, q) => sum + questAward(state, today, q), 0) + Math.round(DAILY_CLEAR_XP * mult)
  const sections: Array<[string, QuestInstance[]]> = [
    ['Penalty', day.quests.filter((q) => q.kind === 'penalty')],
    ['Body & life', day.quests.filter((q) => q.kind === 'standard')],
    ['Mind', day.quests.filter((q) => q.kind === 'mental')],
  ]

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="quest-alert-title">
      <Panel hero>
        <div className="alert-head">
          <span className="alert-mark" aria-hidden="true">!</span>
          <h2>System notice</h2>
          <span className="alert-line" aria-hidden="true" />
        </div>
        <div style={{ textAlign: 'center', margin: '14px 0' }}>
          <div className="label">New daily quest received</div>
          <h1 id="quest-alert-title" className="alert-title">{questName(day.mood, day.condition)}</h1>
          <div className="hint">
            Mood: {day.mood ? MOOD_LABELS[day.mood] : '-'} · Condition: {CONDITION_LABEL[day.condition]}
          </div>
        </div>
        <div className="alert-list">
          {sections.map(([name, list]) =>
            list.length ? (
              <div key={name}>
                <div className="label" style={{ color: name === 'Penalty' ? 'var(--danger)' : 'var(--accent-text)', padding: '8px 0 2px' }}>
                  {name}
                </div>
                {list.map((q) => (
                  <Row key={q.uid} q={q} />
                ))}
              </div>
            ) : null,
          )}
        </div>
        <p className="hint" style={{ margin: '12px 0' }}>
          Reward for clearing all: <b style={{ color: 'var(--text-strong)' }}>+{reward} XP</b>
        </p>
        {day.condition === 'sick' ? (
          <p className="alert-warning calm">Recovery mode: no penalties today. Rest is part of the training.</p>
        ) : (
          <p className="alert-warning">Leave any quest unfinished and the streak breaks. A penalty task will be assigned tomorrow.</p>
        )}
        <button className="btn block" onClick={onAccept} style={{ marginTop: 14 }}>
          Accept
        </button>
      </Panel>
    </div>
  )
}

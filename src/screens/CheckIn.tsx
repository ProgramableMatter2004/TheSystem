// Morning check-in: mood, optional tags, and today's condition.
// The answers shape which quests the System hands out.
import { useState } from 'react'
import { Panel } from '../components/ui'
import { useGame } from '../state/GameContext'
import { checkIn, CHECK_IN_XP } from '../state/actions'
import { MOOD_LABELS, MOOD_TAGS, sickDaysThisMonth } from '../game/daily'
import type { BodyPart, Condition, Mood } from '../game/types'

const MOOD_COLORS: Record<Mood, string> = { 1: '#ff4d6a', 2: '#ff9a3c', 3: '#c3cfdc', 4: '#2fe0d0', 5: '#43f0a0' }

const CONDITIONS: Array<{ id: Condition; label: string; note: string }> = [
  { id: 'normal', label: 'Ready', note: 'Normal day.' },
  { id: 'rest', label: 'Rest day', note: 'Training swaps to recovery. Your streak is safe.' },
  { id: 'sick', label: 'Sick', note: 'Recovery mode: streak frozen, no penalties, 1/4 XP.' },
  { id: 'injured', label: 'Injured', note: 'Only the hurt area rests. Everything else stays.' },
]
const PARTS: BodyPart[] = ['arms', 'legs', 'back', 'core']

export function CheckIn({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { state, today, update } = useGame()
  const existing = state.days[today]
  const [mood, setMood] = useState<Mood | null>(existing?.mood ?? null)
  const [tags, setTags] = useState<string[]>(existing?.tags ?? [])
  const [condition, setCondition] = useState<Condition>(existing?.condition ?? 'normal')
  const [part, setPart] = useState<BodyPart>(existing?.injuredPart ?? 'legs')

  const sickUsed = sickDaysThisMonth(state, today) - (existing?.condition === 'sick' ? 1 : 0)
  const overCap = condition === 'sick' && sickUsed >= state.settings.sickDayCap

  const toggleTag = (t: string) => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]))
  const submit = () => {
    if (!mood) return
    update((s) => checkIn(s, today, { mood, tags, condition, injuredPart: condition === 'injured' ? part : undefined }))
    onDone()
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true">
      <Panel hero title="Status report" aside="Daily check-in">
        <p className="label" style={{ marginTop: 0 }}>How are you feeling?</p>
        <div className="mood-row">
          {([1, 2, 3, 4, 5] as Mood[]).map((m) => (
            <button
              key={m}
              className={`mood ${mood === m ? 'on' : ''}`}
              style={{ ['--c' as string]: MOOD_COLORS[m] }}
              onClick={() => setMood(m)}
            >
              <span className="mood-pips" aria-hidden>
                {[1, 2, 3, 4, 5].map((i) => (
                  <i key={i} className={i <= m ? 'lit' : ''} />
                ))}
              </span>
              {MOOD_LABELS[m]}
            </button>
          ))}
        </div>

        <p className="label">Anything else? (optional)</p>
        <div className="chips" style={{ marginBottom: 16 }}>
          {MOOD_TAGS.map((t) => (
            <button key={t} className={`chip ${tags.includes(t) ? 'on' : ''}`} onClick={() => toggleTag(t)}>
              {t}
            </button>
          ))}
        </div>

        <p className="label">Condition</p>
        <div className="chips">
          {CONDITIONS.map((c) => (
            <button key={c.id} className={`chip ${condition === c.id ? 'on' : ''}`} onClick={() => setCondition(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
        <p className="hint">{CONDITIONS.find((c) => c.id === condition)!.note}</p>
        {condition === 'injured' && (
          <div className="chips" style={{ marginBottom: 12 }}>
            {PARTS.map((p) => (
              <button key={p} className={`chip ${part === p ? 'on' : ''}`} onClick={() => setPart(p)}>
                Rest my {p}
              </button>
            ))}
          </div>
        )}
        {condition === 'sick' && (
          <p className="hint" style={{ color: overCap ? 'var(--stat-end)' : undefined }}>
            Sick days this month: {sickUsed} of {state.settings.sickDayCap}.
            {overCap && ' You are past your usual limit. Recovery mode still works, take care of yourself.'}
          </p>
        )}

        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn ghost" onClick={onClose}>
            {existing ? 'Cancel' : 'Later'}
          </button>
          <button className="btn" disabled={!mood} onClick={submit}>
            {existing ? 'Re-roll' : `Check in +${CHECK_IN_XP}`}
          </button>
        </div>
      </Panel>
    </div>
  )
}

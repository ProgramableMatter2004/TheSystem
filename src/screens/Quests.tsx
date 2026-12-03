// Today's quests, plus the Player's own custom quests.
import { useState } from 'react'
import { Panel, SysTag } from '../components/ui'
import { useGame } from '../state/GameContext'
import { addCustomQuest, removeCustomQuest, toggleQuest } from '../state/actions'
import { isCleared, xpMultiplier } from '../game/daily'
import { STATS, STAT_KEYS } from '../game/stats'
import type { Difficulty, QuestInstance, QuestKind, StatKey } from '../game/types'

function QuestRow({ q, mult, onToggle }: { q: QuestInstance; mult: number; onToggle: () => void }) {
  const xp = q.done ? q.awarded : Math.max(1, Math.round(q.xp * mult))
  return (
    <button className={`quest ${q.done ? 'done' : ''} ${q.kind}`} onClick={onToggle} aria-pressed={q.done}>
      <span className="quest-box" aria-hidden>
        {q.done && (
          <svg viewBox="0 0 16 16">
            <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.2" />
          </svg>
        )}
      </span>
      <span className="quest-body">
        <span className="quest-title">{q.title}</span>
        {q.detail && <span className="hint quest-detail">{q.detail}</span>}
        <span className="quest-meta">
          {q.stats.map((s) => (
            <span key={s} className="stat-pill" style={{ ['--c' as string]: STATS[s].color }}>
              {s}
            </span>
          ))}
          <span className="hint">{q.category}</span>
        </span>
      </span>
      <span className="quest-xp">+{xp}</span>
    </button>
  )
}

const DIFF_XP: Record<Difficulty, number> = { easy: 10, normal: 20, hard: 35 }

function AddQuest() {
  const { update } = useGame()
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<QuestKind>('standard')
  const [stats, setStats] = useState<StatKey[]>(['DIS'])
  const [difficulty, setDifficulty] = useState<Difficulty>('normal')

  const toggleStat = (k: StatKey) =>
    setStats((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : cur.length >= 2 ? [cur[1], k] : [...cur, k]))
  const save = () => {
    if (!title.trim() || stats.length === 0) return
    update((s) =>
      addCustomQuest(s, {
        title: title.trim(),
        kind,
        category: kind === 'mental' ? 'My mind' : 'My quests',
        stats,
        xp: DIFF_XP[difficulty],
        difficulty,
        gentle: difficulty === 'easy',
      }),
    )
    setTitle('')
  }

  return (
    <div>
      <div className="field">
        <label>New quest</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Practice guitar 15 min" />
      </div>
      <p className="label">Type</p>
      <div className="chips" style={{ marginBottom: 12 }}>
        <button className={`chip ${kind === 'standard' ? 'on' : ''}`} onClick={() => setKind('standard')}>
          Body &amp; life
        </button>
        <button className={`chip ${kind === 'mental' ? 'on' : ''}`} onClick={() => setKind('mental')}>
          Mind
        </button>
      </div>
      <p className="label">Feeds (pick 1 or 2)</p>
      <div className="chips" style={{ marginBottom: 12 }}>
        {STAT_KEYS.map((k) => (
          <button
            key={k}
            className={`chip ${stats.includes(k) ? 'on' : ''}`}
            style={stats.includes(k) ? { borderColor: STATS[k].color, color: STATS[k].color } : undefined}
            onClick={() => toggleStat(k)}
          >
            {k}
          </button>
        ))}
      </div>
      <p className="label">Difficulty</p>
      <div className="chips" style={{ marginBottom: 14 }}>
        {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
          <button key={d} className={`chip ${difficulty === d ? 'on' : ''}`} onClick={() => setDifficulty(d)}>
            {d} · {DIFF_XP[d]} XP
          </button>
        ))}
      </div>
      <button className="btn block" disabled={!title.trim() || !stats.length} onClick={save}>
        Add to my quest pool
      </button>
    </div>
  )
}

export function Quests({ openCheckIn }: { openCheckIn: () => void }) {
  const { state, today, update } = useGame()
  const day = state.days[today]
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)

  const toggle = (q: QuestInstance) => {
    update((s) => toggleQuest(s, today, q.uid))
    if (!q.done && day) {
      const xp = Math.max(1, Math.round(q.xp * xpMultiplier(day.condition)))
      setToast({ id: Date.now(), text: `Quest complete  +${xp} XP` })
    }
  }

  const groups: Array<[string, QuestInstance[]]> = day
    ? [
        ['Penalty', day.quests.filter((q) => q.kind === 'penalty')],
        ['Body & Life', day.quests.filter((q) => q.kind === 'standard')],
        ['Mind', day.quests.filter((q) => q.kind === 'mental')],
      ]
    : []
  const mult = day ? xpMultiplier(day.condition) : 1
  const canRedo = day && !day.quests.some((q) => q.done)

  return (
    <div className="stack">
      {!day ? (
        <Panel title="Daily quests">
          <p style={{ marginTop: 0 }}>Check in first. Your mood and condition decide today's quests.</p>
          <button className="btn block" onClick={openCheckIn}>
            Daily check-in
          </button>
        </Panel>
      ) : (
        <>
          {isCleared(day) && (
            <Panel className="cleared">
              <SysTag>Daily quests cleared</SysTag>
              <p style={{ margin: '8px 0 0' }}>
                Bonus +{day.clearBonusAwarded} DIS. {day.condition === 'sick' ? 'Streak frozen while you recover.' : `Streak: ${state.streak}.`}
              </p>
            </Panel>
          )}
          {groups.map(([name, list]) =>
            list.length === 0 ? null : (
              <Panel key={name} title={name} className={name === 'Penalty' ? 'penalty-panel' : ''}>
                {name === 'Penalty' && <p className="hint" style={{ marginTop: 0 }}>Owed from a missed day. Clearing it feeds DIS.</p>}
                <div className="quest-list">
                  {list.map((q) => (
                    <QuestRow key={q.uid} q={q} mult={mult} onToggle={() => toggle(q)} />
                  ))}
                </div>
              </Panel>
            ),
          )}
          {day.condition === 'sick' && <p className="hint">Recovery mode: quests earn 1/4 XP. Rest up.</p>}
          {canRedo && (
            <button className="btn ghost" onClick={openCheckIn}>
              Change check-in
            </button>
          )}
        </>
      )}

      <Panel title="My quest pool">
        <p className="hint" style={{ marginTop: 0 }}>
          Your own quests join the daily rotation alongside the System's.
        </p>
        {state.customQuests.length > 0 && (
          <div className="quest-list" style={{ marginBottom: 16 }}>
            {state.customQuests.map((q) => (
              <div key={q.id} className="custom-row">
                <span>
                  {q.title}{' '}
                  <span className="hint">
                    · {q.kind === 'mental' ? 'Mind' : 'Body & life'} · {q.stats.join(' ')} · {q.xp} XP
                  </span>
                </span>
                <button className="chip" onClick={() => update((s) => removeCustomQuest(s, q.id))} aria-label={`Remove ${q.title}`}>
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
        <AddQuest />
      </Panel>

      {toast && (
        <div key={toast.id} className="toast" onAnimationEnd={() => setToast(null)}>
          {toast.text}
        </div>
      )}
    </div>
  )
}

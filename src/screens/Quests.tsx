// The QUESTS tab: today's quests and your own quest pool (Daily), the habit tracker, the journal,
// Adventures (boss, event, dungeons, challenges, season), the weekly Recap, and the Records trophy room.
import { useState } from 'react'
import { SectionTabs } from './body/shared'
import { Adventures, EncounterCard } from './quests/Adventures'
import { RecapSection } from './quests/Recap'
import { RecordsSection } from './quests/Records'
import { HabitsSection } from './quests/Habits'
import { JournalSection } from './quests/Journal'
import { QuestPoolBrowser } from './quests/QuestPool'
import { Panel, SysTag } from '../components/ui'
import { useGame } from '../state/GameContext'
import { addCustomQuest, questAward, removeCustomQuest, toggleQuest } from '../state/actions'
import { isCleared } from '../game/daily'
import { STATS, STAT_KEYS } from '../game/stats'
import type { Difficulty, QuestInstance, QuestKind, StatKey } from '../game/types'

function QuestRow({ q, award, onToggle, leaving = false }: { q: QuestInstance; award: number; onToggle: () => void; leaving?: boolean }) {
  const xp = q.done ? q.awarded : award
  return (
    <button className={`quest ${q.done ? 'done' : ''} ${q.kind} ${leaving ? 'leaving' : ''}`} onClick={onToggle} aria-pressed={q.done} disabled={leaving}>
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

function Daily({ openCheckIn }: { openCheckIn: () => void }) {
  const { state, today, update } = useGame()
  const day = state.days[today]
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)

  // A quest just completed stays a moment to play its "cleared" animation, then leaves the list.
  const [leaving, setLeaving] = useState<string[]>([])
  const toggle = (q: QuestInstance) => {
    update((s) => toggleQuest(s, today, q.uid))
    if (!q.done && day) {
      setLeaving((l) => [...l, q.uid])
      window.setTimeout(() => setLeaving((l) => l.filter((x) => x !== q.uid)), 700)
      const xp = questAward(state, today, q)
      setToast({ id: Date.now(), text: `Quest complete  +${xp} XP` })
    }
  }

  // Completed quests leave the list for the rest of the day (they're tucked under "Completed today").
  const open = day?.quests.filter((q) => !q.done || leaving.includes(q.uid)) ?? []
  const finished = day?.quests.filter((q) => q.done && !leaving.includes(q.uid)) ?? []
  const groups: Array<[string, QuestInstance[]]> = [
    ['Penalty', open.filter((q) => q.kind === 'penalty')],
    ['Body & Life', open.filter((q) => q.kind === 'standard')],
    ['Mind', open.filter((q) => q.kind === 'mental')],
  ]
  const canRedo = day && !day.quests.some((q) => q.done)
  const [showDone, setShowDone] = useState(false)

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
                    <QuestRow key={q.uid} q={q} award={questAward(state, today, q)} onToggle={() => toggle(q)} leaving={leaving.includes(q.uid)} />
                  ))}
                </div>
              </Panel>
            ),
          )}
          {finished.length > 0 && (
            <Panel
              title="Completed today"
              aside={
                <button className="link-btn" style={{ padding: 0 }} onClick={() => setShowDone(!showDone)}>
                  {showDone ? 'HIDE' : `SHOW ${finished.length}`}
                </button>
              }
            >
              {showDone ? (
                <>
                  <p className="hint" style={{ marginTop: 0 }}>Tapped one by mistake? Tap it again to put it back.</p>
                  <div className="quest-list">
                    {finished.map((q) => (
                      <QuestRow key={q.uid} q={q} award={q.awarded} onToggle={() => toggle(q)} />
                    ))}
                  </div>
                </>
              ) : (
                <p className="hint" style={{ margin: 0 }}>
                  {finished.length} of {day.quests.length} done. New quests arrive with tomorrow's check-in.
                </p>
              )}
            </Panel>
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

      <QuestPoolBrowser />

      {toast && (
        <div key={toast.id} className="toast" onAnimationEnd={() => setToast(null)}>
          {toast.text}
        </div>
      )}
    </div>
  )
}

export type QuestSection = 'daily' | 'habits' | 'journal' | 'adventures' | 'recap' | 'records'
const SECTIONS: Array<[QuestSection, string]> = [
  ['daily', 'Daily'],
  ['habits', 'Habits'],
  ['journal', 'Journal'],
  ['adventures', 'Adventures'],
  ['recap', 'Recap'],
  ['records', 'Records'],
]

export function Quests({ openCheckIn, start = 'daily' }: { openCheckIn: () => void; start?: QuestSection }) {
  const [section, setSection] = useState<QuestSection>(start)
  const go = (s: QuestSection) => {
    setSection(s)
    window.scrollTo(0, 0)
  }
  return (
    <div className="stack">
      <div className="topline">
        <span>SYSTEM // QUESTS</span>
      </div>
      <SectionTabs sections={SECTIONS} value={section} onChange={go} />
      <div key={section} className="stack">
        {section === 'daily' && (
          <>
            <EncounterCard />
            <Daily openCheckIn={openCheckIn} />
          </>
        )}
        {section === 'habits' && <HabitsSection />}
        {section === 'journal' && <JournalSection />}
        {section === 'adventures' && <Adventures />}
        {section === 'recap' && <RecapSection />}
        {section === 'records' && <RecordsSection />}
      </div>
    </div>
  )
}

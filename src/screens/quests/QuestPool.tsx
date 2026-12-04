// QUESTS › Daily › Quest pool: every built-in quest the System can hand out, grouped by
// category. Switch off any you never want to see (they stop showing up in daily draws).
import { useState } from 'react'
import { Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { toggleHiddenQuest } from '../../state/actions'
import { MENTAL_QUESTS, RECOVERY_QUESTS, STANDARD_QUESTS } from '../../data/questPool'
import { STATS } from '../../game/stats'
import type { QuestDef } from '../../game/types'

const groupBy = (list: QuestDef[]) => {
  const out = new Map<string, QuestDef[]>()
  for (const q of list) out.set(q.category, [...(out.get(q.category) ?? []), q])
  return [...out.entries()]
}

const SIDES: Array<[string, QuestDef[]]> = [
  ['Body & life', STANDARD_QUESTS],
  ['Mind', MENTAL_QUESTS],
  ['Rest & sick days', RECOVERY_QUESTS],
]

export function QuestPoolBrowser() {
  const { state, update } = useGame()
  const [open, setOpen] = useState(false)
  const [category, setCategory] = useState<string | null>(null)
  const hidden = new Set(state.settings.hiddenQuests ?? [])
  const total = STANDARD_QUESTS.length + MENTAL_QUESTS.length + RECOVERY_QUESTS.length

  return (
    <Panel
      title="System quest pool"
      aside={
        <button className="link-btn" style={{ padding: 0 }} onClick={() => setOpen(!open)}>
          {open ? 'CLOSE' : 'BROWSE'}
        </button>
      }
    >
      <p className="hint" style={{ marginTop: 0, marginBottom: open ? undefined : 0 }}>
        {total - hidden.size} of {total} quests in rotation. Each day draws a fresh set; yesterday's quests are much less likely to come back right away.
        {open && ' Tap a quest to switch it off or back on.'}
      </p>
      {open &&
        SIDES.map(([side, list]) => (
          <div key={side}>
            <p className="label" style={{ marginTop: 14 }}>
              {side}
            </p>
            {groupBy(list).map(([cat, quests]) => {
              const key = `${side}:${cat}`
              const off = quests.filter((q) => hidden.has(q.id)).length
              return (
                <div key={key}>
                  <button className="pool-cat" onClick={() => setCategory(category === key ? null : key)} aria-expanded={category === key}>
                    <span>{cat}</span>
                    <span className="mono hint">
                      {quests.length - off}/{quests.length} {category === key ? '▴' : '▾'}
                    </span>
                  </button>
                  {category === key &&
                    quests.map((q) => (
                      <button key={q.id} className={`pool-quest ${hidden.has(q.id) ? 'off' : ''}`} aria-pressed={!hidden.has(q.id)} onClick={() => update((s) => toggleHiddenQuest(s, q.id))}>
                        <span className="pool-dot" aria-hidden="true" />
                        <span style={{ flex: 1, minWidth: 0 }}>{q.title}</span>
                        <span className="mono" style={{ fontSize: '0.68rem', color: STATS[q.stats[0]].color }}>
                          {q.stats.join(' ')}
                        </span>
                      </button>
                    ))}
                </div>
              )
            })}
          </div>
        ))}
    </Panel>
  )
}

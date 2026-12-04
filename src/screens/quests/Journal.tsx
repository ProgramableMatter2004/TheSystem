// QUESTS › Journal: a private journal with a prompt of the day. Entries never leave the phone
// (they're included in backup files).
import { useState } from 'react'
import { Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { addEntry, editEntry, JOURNAL_LONG_WORDS, JOURNAL_MIN_WORDS, JOURNAL_XP, removeEntry } from '../../state/journalActions'
import { journalStreak, promptFor, searchEntries, wordCount } from '../../game/journal'
import { MOOD_LABELS } from '../../game/daily'
import { parseKey } from '../../game/dates'
import { XpToast } from '../body/shared'
import type { JournalEntry, Mood } from '../../game/types'

const longDate = (key: string) => parseKey(key).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

function Write() {
  const { state, today, update } = useGame()
  const mood = state.days[today]?.mood ?? null
  const [shuffle, setShuffle] = useState(0)
  const [usePrompt, setUsePrompt] = useState(true)
  const [text, setText] = useState('')
  const [entryMood, setEntryMood] = useState<Mood | null>(mood)
  const prompt = promptFor(today, mood, shuffle)
  const words = wordCount(text)
  const paidToday = state.journal.claimed.includes(`journal:${today}`)

  const save = () => {
    update((s) => addEntry(s, today, { text, mood: entryMood, prompt: usePrompt ? prompt : undefined }))
    setText('')
  }

  return (
    <Panel hero title="Journal" aside={`STREAK ${journalStreak(state.journal.entries, today)}D`}>
      {usePrompt ? (
        <div className="journal-prompt">
          <span className="label">Prompt of the day</span>
          <p>{prompt}</p>
          <div className="row" style={{ gap: 8 }}>
            <button className="chip" onClick={() => setShuffle(shuffle + 1)}>
              New prompt
            </button>
            <button className="chip" onClick={() => setUsePrompt(false)}>
              Write freely
            </button>
          </div>
        </div>
      ) : (
        <button className="link-btn" style={{ marginTop: -4 }} onClick={() => setUsePrompt(true)}>
          USE A PROMPT →
        </button>
      )}
      <textarea className="journal-text" rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write anything. Only you will see it." />
      <div className="chips" style={{ margin: '8px 0 12px' }}>
        {([1, 2, 3, 4, 5] as Mood[]).map((m) => (
          <button key={m} className={`chip ${entryMood === m ? 'on' : ''}`} onClick={() => setEntryMood(entryMood === m ? null : m)}>
            {MOOD_LABELS[m]}
          </button>
        ))}
      </div>
      <button className="btn block" disabled={!text.trim()} onClick={save}>
        Save entry
      </button>
      <p className="hint" style={{ marginBottom: 0 }}>
        {words} word{words === 1 ? '' : 's'} ·{' '}
        {paidToday ? "Today's journal XP earned." : `${JOURNAL_MIN_WORDS}+ words earns +${JOURNAL_XP} XP (INT, SPR) once a day.`} {JOURNAL_LONG_WORDS}+ words also clears a "Journal for 10 minutes" quest.
      </p>
    </Panel>
  )
}

function Entry({ e }: { e: JournalEntry }) {
  const { today, update } = useGame()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(e.text)
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="journal-entry">
      <div className="journal-meta">
        <span className="mono hint">
          {clock(e.at)}
          {e.mood ? ` · ${MOOD_LABELS[e.mood]}` : ''}
        </span>
        <span>
          <button className="link-btn" style={{ padding: 0 }} onClick={() => setEditing(!editing)}>
            {editing ? 'CANCEL' : 'EDIT'}
          </button>
        </span>
      </div>
      {e.prompt && <div className="hint journal-q">{e.prompt}</div>}
      {editing ? (
        <>
          <textarea className="journal-text" rows={6} value={draft} onChange={(x) => setDraft(x.target.value)} />
          <div className="row" style={{ marginTop: 8 }}>
            <button
              className="btn"
              disabled={!draft.trim()}
              onClick={() => {
                update((s) => editEntry(s, today, e.id, draft))
                setEditing(false)
              }}
            >
              Save
            </button>
            <button className={`btn ${confirm ? 'danger' : 'ghost'}`} onClick={() => (confirm ? update((s) => removeEntry(s, e.id)) : setConfirm(true))}>
              {confirm ? 'Tap again to delete' : 'Delete'}
            </button>
          </div>
        </>
      ) : (
        <p className="journal-body">{e.text}</p>
      )}
    </div>
  )
}

export function JournalSection() {
  const { state } = useGame()
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(15)
  const list = searchEntries(state.journal.entries, query)
  const shown = list.slice(0, limit)
  // Group by day, newest first.
  const days = [...new Set(shown.map((e) => e.date))]

  return (
    <>
      <Write />
      <Panel title="Entries" aside={`${state.journal.entries.length} TOTAL`}>
        {state.journal.entries.length > 3 && (
          <div className="field">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your journal" aria-label="Search your journal" />
          </div>
        )}
        {list.length === 0 && <p className="hint" style={{ margin: 0 }}>{query ? 'Nothing matches.' : 'Your entries will show up here.'}</p>}
        {days.map((d) => (
          <div key={d}>
            <div className="label mono" style={{ fontSize: '0.66rem', marginTop: 10 }}>
              {longDate(d).toUpperCase()}
            </div>
            {shown
              .filter((e) => e.date === d)
              .map((e) => (
                <Entry key={e.id} e={e} />
              ))}
          </div>
        ))}
        {list.length > limit && (
          <button className="btn ghost block" style={{ marginTop: 10 }} onClick={() => setLimit(limit + 15)}>
            Show older entries
          </button>
        )}
      </Panel>
      <XpToast />
    </>
  )
}

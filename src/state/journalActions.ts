// Every change to the journal goes through these functions.
//
// XP: the first entry of the day with at least JOURNAL_MIN_WORDS words pays JOURNAL_XP (INT and
// SPR), once a day. A long entry (JOURNAL_LONG_WORDS+) also completes a "Journal for 10 minutes"
// quest if one is on today's list.
import type { GameState, JournalEntry, JournalState, Mood } from '../game/types'
import { goldFor, grantXp, toggleQuest } from './actions'
import { newId } from '../game/money'
import { wordCount } from '../game/journal'

export const JOURNAL_XP = 10
export const JOURNAL_MIN_WORDS = 15
export const JOURNAL_LONG_WORDS = 100

const setJournal = (s: GameState, patch: Partial<JournalState>): GameState => ({ ...s, journal: { ...s.journal, ...patch } })

function payDay(s: GameState, today: string, text: string): GameState {
  const key = `journal:${today}`
  if (s.journal.claimed.includes(key) || wordCount(text) < JOURNAL_MIN_WORDS) return s
  const next = grantXp(s, JOURNAL_XP, ['INT', 'SPR'], today)
  return { ...next, gold: next.gold + goldFor(JOURNAL_XP), journal: { ...next.journal, claimed: [...next.journal.claimed, key] } }
}

function completeJournalQuest(s: GameState, today: string, text: string): GameState {
  if (wordCount(text) < JOURNAL_LONG_WORDS) return s
  const q = s.days[today]?.quests.find((x) => x.defId === 'journal-10' && !x.done)
  return q ? toggleQuest(s, today, q.uid) : s
}

export function addEntry(s: GameState, today: string, e: { text: string; mood: Mood | null; prompt?: string }, now = new Date()): GameState {
  const text = e.text.trim()
  if (!text) return s
  const entry: JournalEntry = { id: newId('jr'), date: today, at: now.toISOString(), text, mood: e.mood, prompt: e.prompt }
  let next = setJournal(s, { entries: [...s.journal.entries, entry] })
  next = payDay(next, today, text)
  return completeJournalQuest(next, today, text)
}

/** Edit an entry's text. An edit made today can still earn today's journal XP. */
export function editEntry(s: GameState, today: string, id: string, text: string): GameState {
  const clean = text.trim()
  const entry = s.journal.entries.find((e) => e.id === id)
  if (!clean || !entry) return s
  let next = setJournal(s, { entries: s.journal.entries.map((e) => (e.id === id ? { ...e, text: clean } : e)) })
  if (entry.date === today) {
    next = payDay(next, today, clean)
    next = completeJournalQuest(next, today, clean)
  }
  return next
}

export function removeEntry(s: GameState, id: string): GameState {
  return setJournal(s, { entries: s.journal.entries.filter((e) => e.id !== id) })
}

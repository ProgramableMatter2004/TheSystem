// Journal helpers: the prompt of the day, word counts and search.
// Entries stay on the phone like everything else.
import type { JournalEntry, JournalState, Mood } from './types'
import { GENTLE_PROMPTS, PROMPTS } from '../data/journal'
import { seededRandom } from './random'
import { addDays } from './dates'

export function newJournal(): JournalState {
  return { entries: [], claimed: [] }
}

/** Today's suggested prompt. Same all day; `shuffle` moves to another one. Rough days get gentle prompts. */
export function promptFor(date: string, mood: Mood | null, shuffle = 0): string {
  const list = mood !== null && mood <= 2 ? GENTLE_PROMPTS : PROMPTS
  const start = Math.floor(seededRandom(`prompt|${date}`)() * list.length)
  return list[(start + shuffle) % list.length]
}

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

/** Newest first, optionally filtered by words in the text or prompt. */
export function searchEntries(entries: JournalEntry[], query: string): JournalEntry[] {
  const q = query.trim().toLowerCase()
  const list = [...entries].sort((a, b) => b.at.localeCompare(a.at))
  return q ? list.filter((e) => e.text.toLowerCase().includes(q) || e.prompt?.toLowerCase().includes(q)) : list
}

/** Days in a row with at least one entry, counting back from today (an empty today doesn't break it). */
export function journalStreak(entries: JournalEntry[], today: string): number {
  const days = new Set(entries.map((e) => e.date))
  let streak = 0
  for (let d = days.has(today) ? today : addDays(today, -1); days.has(d); d = addDays(d, -1)) streak++
  return streak
}

// Every change to reminders and the backup reminder goes through these functions.
import type { BuiltInReminder, GameState, Reminder, RemindersState } from '../game/types'
import { newId } from '../game/money'

const setReminders = (s: GameState, patch: Partial<RemindersState>): GameState => ({ ...s, reminders: { ...s.reminders, ...patch } })

export function addReminder(s: GameState, r: Pick<Reminder, 'title' | 'time' | 'days'>): GameState {
  const title = r.title.trim()
  if (!title || !/^\d{1,2}:\d{2}$/.test(r.time) || r.days.length === 0) return s
  return setReminders(s, { list: [...s.reminders.list, { ...r, title, id: newId('rem'), on: true }] })
}

export function editReminder(s: GameState, id: string, patch: Partial<Omit<Reminder, 'id'>>): GameState {
  if (patch.days && patch.days.length === 0) return s
  return setReminders(s, { list: s.reminders.list.map((r) => (r.id === id ? { ...r, ...patch } : r)) })
}

export function removeReminder(s: GameState, id: string): GameState {
  return setReminders(s, { list: s.reminders.list.filter((r) => r.id !== id) })
}

export function setBuiltIn(s: GameState, key: BuiltInReminder, on: boolean): GameState {
  return setReminders(s, { builtIn: { ...s.reminders.builtIn, [key]: on } })
}

export function setBackupEvery(s: GameState, days: number): GameState {
  return setReminders(s, { backupEvery: Math.max(0, Math.round(days)) })
}

/** Hide an alert until its next day. Old dismissals are dropped so the list stays small. */
export function dismissAlert(s: GameState, today: string, id: string): GameState {
  const kept = Object.fromEntries(Object.entries(s.reminders.dismissed).filter(([, d]) => d === today))
  return setReminders(s, { dismissed: { ...kept, [id]: today } })
}

/** Called after a backup file was saved. */
export function markBackup(s: GameState, today: string): GameState {
  return setReminders(s, { lastBackup: today })
}

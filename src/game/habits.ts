// Habit tracker rules: which habits are due on a day, streaks, and the 7-day grid.
// Pure functions only. Changes to saved data live in state/habitActions.ts.
import type { Habit, HabitState } from './types'
import { addDays, parseKey } from './dates'

export function newHabits(): HabitState {
  return { list: [], log: {}, claimed: [] }
}

export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]
export const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

/** Ideas the Player can add with one tap. */
export const HABIT_IDEAS: Array<Pick<Habit, 'name' | 'kind' | 'stat'>> = [
  { name: 'Glass of water when I wake up', kind: 'build', stat: 'VIT' },
  { name: 'Take my vitamins', kind: 'build', stat: 'VIT' },
  { name: 'Floss', kind: 'build', stat: 'VIT' },
  { name: 'Stretch for 5 minutes', kind: 'build', stat: 'END' },
  { name: 'Read before bed', kind: 'build', stat: 'INT' },
  { name: 'Practice coding or design', kind: 'build', stat: 'INT' },
  { name: 'Journal', kind: 'build', stat: 'SPR' },
  { name: 'Make my bed', kind: 'build', stat: 'DIS' },
  { name: 'Log my spending', kind: 'build', stat: 'WLT' },
  { name: 'Message a friend', kind: 'build', stat: 'CHA' },
  { name: 'No energy drinks', kind: 'quit', stat: 'VIT' },
  { name: 'No vaping or nicotine', kind: 'quit', stat: 'DIS' },
  { name: 'No doom-scrolling in bed', kind: 'quit', stat: 'DIS' },
  { name: 'No impulse buys', kind: 'quit', stat: 'WLT' },
]

/** Is this habit on the schedule for this date? (Not before the day it was made.) */
export function isScheduled(h: Habit, date: string): boolean {
  return date >= h.created && h.days.includes(parseKey(date).getDay())
}

export function isDone(state: HabitState, id: string, date: string): boolean {
  return state.log[date]?.includes(id) ?? false
}

/** Habits shown on today's list. */
export function habitsFor(state: HabitState, date: string): Habit[] {
  return state.list.filter((h) => !h.archived && isScheduled(h, date))
}

/**
 * Current streak: scheduled days in a row that were ticked, counting back from today.
 * Days the habit isn't scheduled are skipped. Today only counts once ticked: an open today
 * doesn't break the streak, since there is still time.
 */
export function habitStreak(state: HabitState, h: Habit, today: string): number {
  let streak = 0
  for (let d = today, guard = 0; d >= h.created && guard < 1000; d = addDays(d, -1), guard++) {
    if (!h.days.includes(parseKey(d).getDay())) continue
    if (isDone(state, h.id, d)) streak++
    else if (d !== today) break
  }
  return streak
}

/** Best streak ever (for the record line). */
export function bestHabitStreak(state: HabitState, h: Habit, today: string): number {
  let best = 0
  let run = 0
  for (let d = h.created, guard = 0; d <= today && guard < 3000; d = addDays(d, 1), guard++) {
    if (!h.days.includes(parseKey(d).getDay())) continue
    if (isDone(state, h.id, d)) best = Math.max(best, ++run)
    else if (d !== today) run = 0
  }
  return best
}

export type GridCell = 'done' | 'missed' | 'off' | 'open'

/** The last 7 days, oldest first: done, missed, off (not scheduled) or open (today, not yet). */
export function weekGrid(state: HabitState, h: Habit, today: string): Array<{ date: string; cell: GridCell }> {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6)
    const cell: GridCell = !isScheduled(h, date) ? 'off' : isDone(state, h.id, date) ? 'done' : date === today ? 'open' : 'missed'
    return { date, cell }
  })
}

/** Share of scheduled days ticked in the last 30 days (0 to 1), or null if none were scheduled. */
export function completionRate(state: HabitState, h: Habit, today: string, days = 30): number | null {
  let due = 0
  let done = 0
  for (let i = 0; i < days; i++) {
    const date = addDays(today, -i)
    if (!isScheduled(h, date)) continue
    if (date === today && !isDone(state, h.id, date)) continue // today isn't over
    due++
    if (isDone(state, h.id, date)) done++
  }
  return due ? done / due : null
}

/** "Every day", "Weekdays", "Mon, Wed, Fri"... */
export function scheduleText(days: number[]): string {
  const set = [...days].sort()
  if (set.length === 7) return 'Every day'
  if (set.join() === '1,2,3,4,5') return 'Weekdays'
  if (set.join() === '0,6') return 'Weekends'
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return set.map((d) => names[d]).join(', ')
}

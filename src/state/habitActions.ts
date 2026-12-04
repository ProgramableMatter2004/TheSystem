// Every change to habits goes through these functions (same pattern as actions.ts).
//
// XP: each habit ticked pays HABIT_XP to its stat, once per habit per day, up to
// HABIT_DAILY_CAP a day (so making 40 habits can't farm XP). Streak milestones pay a bonus once.
import type { GameState, Habit, HabitState } from '../game/types'
import { goldFor, grantXp } from './actions'
import { newId } from '../game/money'
import { habitStreak, isScheduled } from '../game/habits'
import { notify } from '../game/rewards'

export const HABIT_XP = 5
export const HABIT_DAILY_CAP = 30
/** Streak length -> bonus XP. */
export const HABIT_MILESTONES: Array<[number, number]> = [
  [7, 20],
  [30, 60],
  [100, 150],
]

const setHabits = (s: GameState, patch: Partial<HabitState>): GameState => ({ ...s, habits: { ...s.habits, ...patch } })

function pay(s: GameState, key: string, xp: number, stat: Habit['stat'], today: string): GameState {
  if (s.habits.claimed.includes(key)) return s
  const next = grantXp(s, xp, [stat], today)
  return { ...next, gold: next.gold + goldFor(xp), habits: { ...next.habits, claimed: [...next.habits.claimed, key] } }
}

/** XP habits already paid today. */
export function habitXpOn(h: HabitState, date: string): number {
  return h.claimed.filter((k) => k.startsWith(`habit:${date}:`)).length * HABIT_XP
}

export function addHabit(s: GameState, today: string, h: Pick<Habit, 'name' | 'kind' | 'stat' | 'days'>): GameState {
  const name = h.name.trim()
  if (!name || h.days.length === 0) return s
  const habit: Habit = { ...h, name, id: newId('habit'), created: today, archived: false }
  return setHabits(s, { list: [...s.habits.list, habit] })
}

export function editHabit(s: GameState, id: string, patch: Partial<Pick<Habit, 'name' | 'kind' | 'stat' | 'days' | 'archived'>>): GameState {
  if (patch.days && patch.days.length === 0) return s
  return setHabits(s, { list: s.habits.list.map((h) => (h.id === id ? { ...h, ...patch } : h)) })
}

/** Delete a habit and its history for good. (Archiving keeps the history.) */
export function removeHabit(s: GameState, id: string): GameState {
  const log = Object.fromEntries(Object.entries(s.habits.log).map(([d, ids]) => [d, ids.filter((x) => x !== id)]))
  return setHabits(s, { list: s.habits.list.filter((h) => h.id !== id), log })
}

/** Tick or untick a habit for a day. Ticking today pays XP once; streak milestones pay a bonus once. */
export function toggleHabit(s: GameState, today: string, id: string, date = today): GameState {
  const habit = s.habits.list.find((h) => h.id === id)
  if (!habit || date > today || !isScheduled(habit, date)) return s
  const ticked = s.habits.log[date] ?? []
  const on = !ticked.includes(id)
  let next = setHabits(s, { log: { ...s.habits.log, [date]: on ? [...ticked, id] : ticked.filter((x) => x !== id) } })
  if (!on) return next // unticking keeps what was paid, but it can't be paid again
  // Only ticks for today pay (filling in a forgotten yesterday fixes the streak, without XP).
  if (date === today && habitXpOn(next.habits, today) < HABIT_DAILY_CAP) {
    next = pay(next, `habit:${today}:${id}`, HABIT_XP, habit.stat, today)
  }
  const streak = habitStreak(next.habits, habit, today)
  for (const [days, xp] of HABIT_MILESTONES) {
    const key = `habitstreak:${id}:${days}`
    if (streak >= days && !next.habits.claimed.includes(key)) {
      next = pay(next, key, xp, habit.stat, today)
      next = notify(next, { kind: 'achievement', title: `${days}-day habit streak`, detail: `${habit.name}: ${days} in a row. +${xp} ${habit.stat} XP.` })
    }
  }
  return next
}

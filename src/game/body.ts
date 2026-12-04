// Training, body stats and sleep math. Pure functions only (no React), so they are easy to test.
import type { BodyLog, BodyState, ExerciseKind, Routine, SleepLog, Workout, WorkoutEntry } from './types'
import { addDays, monthOf } from './dates'

// ----- Exercises and routines -----

/** Suggestions for the exercise name box. The Player can type any name. */
export const EXERCISES: Array<{ name: string; kind: ExerciseKind }> = [
  { name: 'Bench press', kind: 'strength' },
  { name: 'Incline dumbbell press', kind: 'strength' },
  { name: 'Overhead press', kind: 'strength' },
  { name: 'Push-up', kind: 'strength' },
  { name: 'Dip', kind: 'strength' },
  { name: 'Tricep pushdown', kind: 'strength' },
  { name: 'Lateral raise', kind: 'strength' },
  { name: 'Deadlift', kind: 'strength' },
  { name: 'Barbell row', kind: 'strength' },
  { name: 'Dumbbell row', kind: 'strength' },
  { name: 'Pull-up', kind: 'strength' },
  { name: 'Lat pulldown', kind: 'strength' },
  { name: 'Bicep curl', kind: 'strength' },
  { name: 'Squat', kind: 'strength' },
  { name: 'Leg press', kind: 'strength' },
  { name: 'Lunge', kind: 'strength' },
  { name: 'Romanian deadlift', kind: 'strength' },
  { name: 'Leg curl', kind: 'strength' },
  { name: 'Calf raise', kind: 'strength' },
  { name: 'Plank', kind: 'strength' },
  { name: 'Hanging leg raise', kind: 'strength' },
  { name: 'Run', kind: 'cardio' },
  { name: 'Walk', kind: 'cardio' },
  { name: 'Bike', kind: 'cardio' },
  { name: 'Rowing machine', kind: 'cardio' },
  { name: 'Stair climber', kind: 'cardio' },
  { name: 'Elliptical', kind: 'cardio' },
  { name: 'Jump rope', kind: 'cardio' },
  { name: 'Swim', kind: 'cardio' },
]

export function kindOf(name: string): ExerciseKind {
  return EXERCISES.find((e) => e.name.toLowerCase() === name.trim().toLowerCase())?.kind ?? 'strength'
}

/** A fresh exercise row: 3 empty sets for strength, blank minutes for cardio. */
export function newEntry(exercise: string, kind: ExerciseKind = kindOf(exercise), sets = 3, reps = 10): WorkoutEntry {
  return {
    exercise,
    kind,
    sets: kind === 'strength' ? Array.from({ length: sets }, () => ({ weight: 0, reps })) : [],
    minutes: kind === 'cardio' ? 30 : 0,
    distance: 0,
  }
}

const r = (id: string, name: string, list: Array<[string, number, number]>, cardio: Array<[string, number]> = []): Routine => ({
  id,
  name,
  builtIn: true,
  entries: [...list.map(([n, sets, reps]) => newEntry(n, 'strength', sets, reps)), ...cardio.map(([n, min]) => ({ ...newEntry(n, 'cardio'), minutes: min }))],
})

/** Starter routines. The Player can add their own or save any finished workout as a routine. */
export const BUILT_IN_ROUTINES: Routine[] = [
  r('rt-push', 'Push day', [['Bench press', 4, 8], ['Overhead press', 3, 8], ['Incline dumbbell press', 3, 10], ['Lateral raise', 3, 12], ['Tricep pushdown', 3, 12]]),
  r('rt-pull', 'Pull day', [['Deadlift', 3, 5], ['Pull-up', 3, 8], ['Barbell row', 3, 8], ['Lat pulldown', 3, 10], ['Bicep curl', 3, 12]]),
  r('rt-legs', 'Leg day', [['Squat', 4, 6], ['Romanian deadlift', 3, 8], ['Leg press', 3, 10], ['Leg curl', 3, 12], ['Calf raise', 4, 12]]),
  r('rt-full', 'Full body', [['Squat', 3, 8], ['Bench press', 3, 8], ['Barbell row', 3, 8], ['Overhead press', 2, 10], ['Plank', 3, 1]]),
  r('rt-home', 'No-equipment home', [['Push-up', 4, 15], ['Lunge', 3, 12], ['Dip', 3, 10], ['Plank', 3, 1], ['Hanging leg raise', 3, 10]]),
  r('rt-cardio', 'Cardio 30', [], [['Run', 30]]),
]

export function newBody(): BodyState {
  return {
    workouts: [],
    routines: [],
    active: null,
    gymMonthly: 0,
    logs: [],
    photos: [],
    startWeight: 0,
    sleep: [],
    sleepStarted: null,
    targetBed: '22:30',
    targetWake: '06:30',
    claimed: [],
  }
}

// ----- Workout math -----

/** Estimated one-rep max (Epley formula). Used to compare sets with different reps. */
export function oneRepMax(weight: number, reps: number): number {
  if (!(weight > 0) || !(reps > 0)) return 0
  return reps === 1 ? weight : Math.round(weight * (1 + reps / 30))
}

/** Total pounds moved: weight x reps for every set. */
export function volume(w: Workout): number {
  return w.entries.reduce((sum, e) => sum + e.sets.reduce((s, x) => s + x.weight * x.reps, 0), 0)
}

export function cardioMinutes(w: Workout): number {
  return w.entries.filter((e) => e.kind === 'cardio').reduce((s, e) => s + e.minutes, 0)
}

/** Only sets that were actually done: reps filled in, and not left unticked during a workout. */
export function doneSets(e: WorkoutEntry) {
  return e.sets.filter((s) => s.reps > 0 && s.done !== false)
}

export function hasStrength(w: Workout): boolean {
  return w.entries.some((e) => e.kind === 'strength' && doneSets(e).length > 0)
}

export interface Record_ {
  exercise: string
  weight: number
  reps: number
  e1rm: number
  date: string
}

/** Best set (by estimated 1-rep max) for every weighted exercise. */
export function personalRecords(workouts: Workout[]): Record<string, Record_> {
  const out: Record<string, Record_> = {}
  for (const w of [...workouts].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const e of w.entries) {
      if (e.kind !== 'strength') continue
      const key = e.exercise.trim().toLowerCase()
      for (const s of e.sets) {
        const est = oneRepMax(s.weight, s.reps)
        if (est > (out[key]?.e1rm ?? 0)) out[key] = { exercise: e.exercise.trim(), weight: s.weight, reps: s.reps, e1rm: est, date: w.date }
      }
    }
  }
  return out
}

/** Exercises in `w` that beat every earlier record. */
export function newRecords(w: Workout, earlier: Workout[]): string[] {
  const before = personalRecords(earlier)
  const now = personalRecords([w])
  return Object.keys(now).filter((k) => now[k].e1rm > (before[k]?.e1rm ?? 0) && before[k] !== undefined)
}

/** The last time this exercise was done, so a new workout can start from those numbers. */
export function lastTime(workouts: Workout[], exercise: string): WorkoutEntry | undefined {
  const key = exercise.trim().toLowerCase()
  for (const w of [...workouts].sort((a, b) => b.date.localeCompare(a.date))) {
    const e = w.entries.find((x) => x.exercise.trim().toLowerCase() === key)
    if (e) return e
  }
  return undefined
}

/** Cost per workout this month: membership spread over this month's sessions, plus any one-off fees. */
export function costPerWorkout(body: BodyState, month: string): { count: number; perWorkout: number; total: number } {
  const list = body.workouts.filter((w) => monthOf(w.date) === month)
  const total = body.gymMonthly + list.reduce((s, w) => s + w.cost, 0)
  return { count: list.length, total, perWorkout: list.length ? total / list.length : total }
}

// ----- Body stats -----

/** Most recent value of one number (weight, body fat...) and the date it was logged. */
export function latest(logs: BodyLog[], pick: (l: BodyLog) => number | undefined): { value: number; date: string } | null {
  const sorted = [...logs].sort((a, b) => b.date.localeCompare(a.date))
  for (const l of sorted) {
    const v = pick(l)
    if (v && v > 0) return { value: v, date: l.date }
  }
  return null
}

/** How far from the start weight to the goal weight, 0 to 1. Works for losing or gaining. */
export function goalProgress(start: number, current: number, goal: number): number {
  if (!(start > 0) || !(goal > 0) || start === goal) return current === goal ? 1 : 0
  return Math.max(0, Math.min(1, (start - current) / (start - goal)))
}

/** Weight points for the trend line, oldest first. */
export function weightSeries(logs: BodyLog[], days: number, today: string): Array<{ date: string; value: number }> {
  const from = addDays(today, -days)
  return logs
    .filter((l) => l.weight > 0 && l.date >= from)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((l) => ({ date: l.date, value: l.weight }))
}

// ----- Sleep -----

/** Minutes after midnight for 'HH:MM'. */
export function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export function fromMinutes(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/** Hours from bedtime to wake time, crossing midnight when needed. */
export function sleepHours(bed: string, wake: string): number {
  let diff = toMinutes(wake) - toMinutes(bed)
  if (diff <= 0) diff += 1440
  return Math.round((diff / 60) * 100) / 100
}

/**
 * Recommended sleep by age (National Sleep Foundation / CDC ranges):
 * 6-12: 9-12 h, 13-17: 8-10 h, 18-64: 7-9 h, 65+: 7-8 h.
 */
export function sleepRange(age: number): { low: number; high: number } {
  if (age < 13) return { low: 9, high: 12 }
  if (age < 18) return { low: 8, high: 10 }
  if (age < 65) return { low: 7, high: 9 }
  return { low: 7, high: 8 }
}

/**
 * Tonight's target: the middle of the age range, plus 30 minutes after a hard training day
 * (lifting, or 45+ minutes of cardio) and 30 more while bulking. Never above the top of the range.
 */
export function sleepNeed(age: number, opts: { hardTraining: boolean; bulking: boolean }): number {
  const { low, high } = sleepRange(age)
  let need = (low + high) / 2
  if (opts.hardTraining) need += 0.5
  if (opts.bulking) need += 0.5
  return Math.min(high, need)
}

/** Was the day before `date` a hard training day? Rest needs go up the next night. */
export function hardTrainingBefore(workouts: Workout[], date: string): boolean {
  const day = addDays(date, -1)
  return workouts.some((w) => w.date === day && (hasStrength(w) || cardioMinutes(w) >= 45))
}

/**
 * Sleep score, 0 to 100.
 * - 70 points for length: full marks at your need, less the shorter you sleep. Way too long also loses a little.
 * - 30 points for keeping to your target bedtime: full within 30 minutes, none at 2 hours off.
 */
export function sleepScore(log: Pick<SleepLog, 'bed' | 'hours'>, need: number, high: number, targetBed: string): number {
  let length = Math.min(1, log.hours / need) * 70
  if (log.hours > high + 1) length -= Math.min(20, (log.hours - high - 1) * 10)
  let off = Math.abs(toMinutes(log.bed) - toMinutes(targetBed))
  if (off > 720) off = 1440 - off // 23:30 vs 00:15 is 45 minutes apart, not 23 hours
  const timing = off <= 30 ? 30 : off >= 120 ? 0 : 30 * (1 - (off - 30) / 90)
  return Math.max(0, Math.round(length + timing))
}

/** Hours short of your need over the last 7 nights (nights not logged don't count). */
export function sleepDebt(sleep: SleepLog[], today: string, needFor: (date: string) => number): number {
  const from = addDays(today, -6)
  const debt = sleep.filter((s) => s.date >= from && s.date <= today).reduce((sum, s) => sum + Math.max(0, needFor(s.date) - s.hours), 0)
  return Math.round(debt * 10) / 10
}

export function hoursText(h: number): string {
  const whole = Math.floor(h)
  const min = Math.round((h - whole) * 60)
  return min ? `${whole}h ${String(min).padStart(2, '0')}m` : `${whole}h`
}

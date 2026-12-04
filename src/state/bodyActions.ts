// Every change to training, body stats and sleep goes through these functions
// (same pattern as actions.ts and moneyActions.ts): take the state, return a NEW state.
//
// Rewards use "claim keys" like the Money tab, so each one is paid once
// (one lifting reward per day, one weigh-in per day...). Deleting and re-adding can't farm XP.
import type { BodyLog, BodyState, GameState, Routine, SleepLog, StatKey, Workout, WorkoutEntry } from '../game/types'
import { goldFor, grantXp, toggleQuest } from './actions'
import { newId } from '../game/money'
import { addDays, parseKey } from '../game/dates'
import { goalFromWeights } from '../game/macros'
import {
  cardioMinutes, doneSets, fromMinutes, goalProgress, hardTrainingBefore, hasStrength, lastTime, latest, newRecords,
  sleepHours, sleepNeed, sleepRange, sleepScore,
} from '../game/body'

export const BODY_XP = {
  lift: 30, // a strength workout (once a day), STR
  cardio: 20, // a cardio session (once a day), END
  record: 15, // each new personal record, STR
  weighIn: 5, // once a day, VIT
  measure: 10, // measurements, once a week, VIT
  photo: 10, // progress photo, once a week, VIT
  goalStep: 50, // every 25% of the way to your goal weight, VIT
  sleepBase: 5, // logging a night, VIT. Plus up to 10 more from the sleep score.
}

const setBody = (s: GameState, patch: Partial<BodyState>): GameState => ({ ...s, body: { ...s.body, ...patch } })

/** Pay XP (and Gold) once per claim key. */
function reward(s: GameState, key: string, xp: number, stats: StatKey[]): GameState {
  if (s.body.claimed.includes(key) || xp <= 0) return s
  const next = grantXp(s, xp, stats)
  return { ...next, gold: next.gold + goldFor(xp), body: { ...next.body, claimed: [...next.body.claimed, key] } }
}

/** If today's quest list has this quest and it's not done yet, complete it. */
function autoComplete(s: GameState, today: string, defId: string): GameState {
  const q = s.days[today]?.quests.find((x) => x.defId === defId && !x.done)
  return q ? toggleQuest(s, today, q.uid) : s
}

/** Monday of the week a date falls in. Used for once-a-week rewards. */
export function weekOf(date: string): string {
  const dow = parseKey(date).getDay()
  return addDays(date, -((dow + 6) % 7))
}

// ----- Workouts -----

/** Start a workout, from a routine or blank. Weights are filled in from the last time you did each exercise. */
export function startWorkout(s: GameState, today: string, routine?: Routine): GameState {
  const entries: WorkoutEntry[] = (routine?.entries ?? []).map((e) => {
    const last = lastTime(s.body.workouts, e.exercise)
    // Sets start unticked: the Player ticks each one off as it's done.
    const lastWeight = last && e.kind === 'strength' ? Math.max(0, ...doneSets(last).map((x) => x.weight)) : 0
    return { ...e, sets: e.sets.map((set) => ({ ...set, weight: lastWeight || set.weight, done: false })) }
  })
  const w: Workout = { id: newId('wo'), date: today, name: routine?.name ?? 'Workout', entries, minutes: 0, cost: 0 }
  return setBody(s, { active: w })
}

export function updateActive(s: GameState, w: Workout): GameState {
  return setBody(s, { active: w })
}

export function cancelWorkout(s: GameState): GameState {
  return setBody(s, { active: null })
}

/** Clean a workout: drop empty sets and exercises that weren't done. */
export function cleanWorkout(w: Workout): Workout {
  // Nothing ticked at all? The Player probably just filled in numbers: keep every filled-in set.
  const ticked = w.entries.some((e) => e.sets.some((s) => s.done))
  const entries = w.entries
    .map((e) => (e.kind === 'strength' ? { ...e, sets: e.sets.filter((s) => s.reps > 0 && (s.done || !ticked)).map(({ weight, reps }) => ({ weight, reps })) } : e))
    .filter((e) => e.exercise.trim() && (e.kind === 'strength' ? e.sets.length > 0 : e.minutes > 0))
  return { ...w, name: w.name.trim() || 'Workout', entries }
}

/** Save the active workout to history and pay its rewards. */
export function finishWorkout(s: GameState, today: string): GameState {
  if (!s.body.active) return s
  const w = cleanWorkout(s.body.active)
  if (w.entries.length === 0) return setBody(s, { active: null })
  const records = newRecords(w, s.body.workouts)
  let next = setBody(s, { active: null, workouts: [...s.body.workouts, w] })
  if (w.date !== today) return next // back-filled workouts are saved but don't pay XP

  if (hasStrength(w)) {
    next = reward(next, `lift:${today}`, BODY_XP.lift, ['STR'])
    next = autoComplete(next, today, 'lift-session')
  }
  const cardio = cardioMinutes(w)
  if (cardio > 0) next = reward(next, `cardio:${today}`, BODY_XP.cardio, ['END'])
  if (cardio >= 30) next = autoComplete(next, today, 'cardio-30')
  const walked = w.entries.filter((e) => e.exercise.toLowerCase() === 'walk').reduce((t, e) => t + e.minutes, 0)
  if (walked >= 20) next = autoComplete(next, today, 'walk-20')
  if (w.entries.some((e) => e.exercise.toLowerCase() === 'run' && e.distance >= 3.1)) next = autoComplete(next, today, 'run-5k')
  for (const r of records) next = reward(next, `pr:${r}:${today}`, BODY_XP.record, ['STR'])
  return next
}

export function deleteWorkout(s: GameState, id: string): GameState {
  return setBody(s, { workouts: s.body.workouts.filter((w) => w.id !== id) })
}

export function saveRoutine(s: GameState, r: { id?: string; name: string; entries: WorkoutEntry[] }): GameState {
  if (!r.name.trim() || r.entries.length === 0) return s
  // Routines keep the plan (exercises, set count, reps), not the weights.
  const entries = r.entries.map((e) => ({ ...e, sets: e.sets.map((x) => ({ weight: 0, reps: x.reps })) }))
  const routine: Routine = { id: r.id ?? newId('rt'), name: r.name.trim(), entries }
  const exists = s.body.routines.some((x) => x.id === routine.id)
  return setBody(s, { routines: exists ? s.body.routines.map((x) => (x.id === routine.id ? routine : x)) : [...s.body.routines, routine] })
}

export function removeRoutine(s: GameState, id: string): GameState {
  return setBody(s, { routines: s.body.routines.filter((r) => r.id !== id) })
}

export function setGymMonthly(s: GameState, amount: number): GameState {
  return setBody(s, { gymMonthly: Math.max(0, amount) })
}

// ----- Body stats -----

/** Log weight, body fat and/or measurements for a day. Logging the same day again updates it. */
export function logBody(s: GameState, today: string, log: BodyLog): GameState {
  const measures = Object.fromEntries(Object.entries(log.measures).filter(([, v]) => v && v > 0))
  const clean: BodyLog = { ...log, weight: log.weight > 0 ? log.weight : 0, bodyFat: log.bodyFat > 0 ? log.bodyFat : 0, measures }
  if (!clean.weight && !clean.bodyFat && Object.keys(measures).length === 0) return s
  const old = s.body.logs.find((l) => l.date === log.date)
  const merged: BodyLog = old
    ? { date: log.date, weight: clean.weight || old.weight, bodyFat: clean.bodyFat || old.bodyFat, measures: { ...old.measures, ...measures } }
    : clean
  const logs = [...s.body.logs.filter((l) => l.date !== log.date), merged]
  let next = setBody(s, { logs, startWeight: s.body.startWeight || s.profile?.weightLb || merged.weight })

  // The newest weigh-in becomes the profile weight (used for macros and goal progress).
  const newest = latest(logs, (l) => l.weight)
  if (next.profile && newest && newest.date === log.date) next = { ...next, profile: { ...next.profile, weightLb: newest.value } }

  if (merged.weight > 0) next = reward(next, `weigh:${today}`, BODY_XP.weighIn, ['VIT'])
  if (Object.keys(measures).length > 0) next = reward(next, `measure:${weekOf(today)}`, BODY_XP.measure, ['VIT'])

  // Goal milestones: 25%, 50%, 75% and 100% of the way to your goal weight.
  const goal = next.profile?.goalWeightLb ?? 0
  if (newest && goal) {
    const progress = goalProgress(next.body.startWeight, newest.value, goal)
    for (const step of [25, 50, 75, 100]) {
      if (progress * 100 >= step) next = reward(next, `wgoal:${next.body.startWeight}:${goal}:${step}`, BODY_XP.goalStep, ['VIT'])
    }
  }
  return next
}

export function removeBodyLog(s: GameState, date: string): GameState {
  return setBody(s, { logs: s.body.logs.filter((l) => l.date !== date) })
}

/** Start body tracking over from the current weight (after changing goals, for example). */
export function resetStartWeight(s: GameState): GameState {
  return setBody(s, { startWeight: s.profile?.weightLb ?? s.body.startWeight })
}

export function addPhoto(s: GameState, today: string, photo: { id: string; date: string; note: string }): GameState {
  const next = setBody(s, { photos: [...s.body.photos, photo] })
  return reward(next, `photo:${weekOf(today)}`, BODY_XP.photo, ['VIT'])
}

export function removePhoto(s: GameState, id: string): GameState {
  return setBody(s, { photos: s.body.photos.filter((p) => p.id !== id) })
}

// ----- Sleep -----

/** How much sleep the Player needs for the night ending on `date`. */
export function sleepNeedFor(s: GameState, date: string): number {
  const p = s.profile
  const bulking = p ? goalFromWeights(p.weightLb, p.goalWeightLb) === 'gain' : false
  return sleepNeed(p?.age ?? 30, { hardTraining: hardTrainingBefore(s.body.workouts, date), bulking })
}

export function scoreFor(s: GameState, log: SleepLog): number {
  return sleepScore(log, sleepNeedFor(s, log.date), sleepRange(s.profile?.age ?? 30).high, s.body.targetBed)
}

/** Log a night by bed and wake time. Filed under `date`, the morning you woke up. */
export function logSleep(s: GameState, today: string, night: { date: string; bed: string; wake: string }): GameState {
  const hours = sleepHours(night.bed, night.wake)
  if (!(hours > 0) || hours > 16) return s
  const log: SleepLog = { ...night, hours }
  const next = setBody(s, { sleep: [...s.body.sleep.filter((x) => x.date !== night.date), log], sleepStarted: null })
  // Only last night (or the night before) pays XP, so old nights can't be back-filled for XP.
  if (night.date < addDays(today, -1)) return next
  const xp = BODY_XP.sleepBase + Math.round(scoreFor(next, log) / 10)
  return reward(next, `sleep:${night.date}`, xp, ['VIT'])
}

/** One-tap: "Going to bed". */
export function startSleep(s: GameState, now: Date): GameState {
  return setBody(s, { sleepStarted: now.toISOString() })
}

/** One-tap: "I'm up". Turns the bedtime tap into a logged night. */
export function wakeUp(s: GameState, today: string, now: Date): GameState {
  if (!s.body.sleepStarted) return s
  const started = new Date(s.body.sleepStarted)
  const bed = fromMinutes(started.getHours() * 60 + started.getMinutes())
  const wake = fromMinutes(now.getHours() * 60 + now.getMinutes())
  // A tap more than 16 hours old was probably forgotten: drop it.
  if (now.getTime() - started.getTime() > 16 * 3600_000) return setBody(s, { sleepStarted: null })
  return logSleep(s, today, { date: today, bed, wake })
}

export function cancelSleep(s: GameState): GameState {
  return setBody(s, { sleepStarted: null })
}

export function removeSleep(s: GameState, date: string): GameState {
  return setBody(s, { sleep: s.body.sleep.filter((x) => x.date !== date) })
}

export function setSleepTargets(s: GameState, patch: { targetBed?: string; targetWake?: string }): GameState {
  return setBody(s, patch)
}

/** Did the Player sleep less than the bottom of their healthy range on the night ending `date`? */
export function shortOnSleep(s: GameState, date: string): boolean {
  const night = s.body.sleep.find((x) => x.date === date)
  return !!night && night.hours < sleepRange(s.profile?.age ?? 30).low
}

// Rules for the variety systems (round 4, part 2): random encounters, weekly events, seasons,
// monthly bosses, dungeons, big challenges, weekly goals, the weekly recap and achievements.
// Pure functions: they take the state and return a new one.
import type { AdventureState, ChallengeRun, DungeonRun, GameState, Snapshot, StatKey, WeeklyGoal, WeeklyGoalKind } from './types'
import {
  ACHIEVEMENTS, ACHIEVEMENT_GOLD, BOOK_XP, BOSSES, CHALLENGES, DUNGEONS, ENCOUNTERS, EVENT_BOOST_PCT, SEASONS, SEASON_BOOST_PCT, SEASON_CLEARS,
  WEEKLY_EVENTS, type BossDef, type EncounterDef, type SeasonDef, type WeeklyEventDef,
} from '../data/adventure'
import { addDays, dateKey, daysBetween, monthOf, parseKey } from './dates'
import { seededRandom } from './random'
import { isCleared } from './daily'
import { STAT_KEYS } from './stats'
import { giveLoot, notify } from './rewards'
import { goldFor, grantXp } from '../state/actions'
import { hasStrength, cardioMinutes } from './body'

export function newAdventure(): AdventureState {
  return { encounters: [], dungeons: [], challenges: [], weekSnaps: {}, monthSnaps: {}, goals: {}, bosses: {}, achievements: {}, claimed: [] }
}

const setAdv = (s: GameState, patch: Partial<AdventureState>): GameState => ({ ...s, adventure: { ...s.adventure, ...patch } })
const runId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/** Pay XP + Gold once per claim key. */
function pay(s: GameState, key: string, xp: number, stats: StatKey[], gold: number, today: string): GameState {
  if (s.adventure.claimed.includes(key)) return s
  const next = grantXp(s, xp, stats, today)
  return setAdv({ ...next, gold: next.gold + gold }, { claimed: [...next.adventure.claimed, key] })
}

// ----- Calendar helpers -----

/** Monday of the week a date is in. Weeks run Monday to Sunday. */
export function weekStart(date: string): string {
  const dow = parseKey(date).getDay() // 0 = Sunday
  return addDays(date, -((dow + 6) % 7))
}

function snapshot(s: GameState): Snapshot {
  return { totalXp: s.totalXp, statXp: { ...s.statXp }, gold: s.gold }
}

/** Stat XP earned since a snapshot (the "to" side defaults to now). */
export function gainedSince(from: Snapshot | undefined, to: Snapshot): Record<StatKey, number> {
  return Object.fromEntries(STAT_KEYS.map((k) => [k, Math.max(0, to.statXp[k] - (from?.statXp[k] ?? to.statXp[k]))])) as Record<StatKey, number>
}

// ----- Seasons and weekly events -----

export function seasonFor(date: string): SeasonDef {
  const m = parseKey(date).getMonth() + 1
  if (m === 12 || m <= 2) return SEASONS.bulk
  if (m <= 5) return SEASONS.bloom
  if (m <= 8) return SEASONS.shred
  return SEASONS.harvest
}

/** A key for one season in one year, e.g. 'bulk-2026' (December counts with the next Jan and Feb). */
export function seasonKey(date: string): string {
  const d = parseKey(date)
  const year = d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear()
  return `${seasonFor(date).id}-${year}`
}

/** This week's event. Picked by date, so it's the same all week and never repeats two weeks running. */
export function weeklyEvent(date: string): WeeklyEventDef {
  const week = weekStart(date)
  const pick = (w: string) => Math.floor(seededRandom(`event|${w}`)() * WEEKLY_EVENTS.length)
  let i = pick(week)
  if (i === pick(addDays(week, -7))) i = (i + 1) % WEEKLY_EVENTS.length
  return WEEKLY_EVENTS[i]
}

/** XP multiplier from the weekly event (+25% to its stat) and the season (+10% to its stats). */
export function adventureBoost(stats: StatKey[], today: string): number {
  let mult = 1
  if (stats.includes(weeklyEvent(today).stat)) mult *= 1 + EVENT_BOOST_PCT / 100
  if (seasonFor(today).boost.some((k) => stats.includes(k))) mult *= 1 + SEASON_BOOST_PCT / 100
  return mult
}

// ----- Random encounters -----

export interface ScheduledEncounter {
  date: string
  hour: number
  def: EncounterDef
}

/** This month's encounters: 8 to 15 of them on random days, at random times between 9 AM and 8 PM. */
export function encounterSchedule(month: string): ScheduledEncounter[] {
  const rand = seededRandom(`encounters|${month}`)
  const [y, m] = month.split('-').map(Number)
  const daysInMonth = new Date(y, m, 0).getDate()
  const count = 8 + Math.floor(rand() * 8) // 8..15
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const out: ScheduledEncounter[] = []
  for (let i = 0; i < count && days.length; i++) {
    const day = days.splice(Math.floor(rand() * days.length), 1)[0]
    out.push({ date: `${month}-${String(day).padStart(2, '0')}`, hour: 9 + Math.floor(rand() * 12), def: ENCOUNTERS[Math.floor(rand() * ENCOUNTERS.length)] })
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}

/** The encounter waiting right now, if any. It appears at its hour and expires at midnight. */
export function activeEncounter(s: GameState, today: string, hour: number): ScheduledEncounter | null {
  const e = encounterSchedule(monthOf(today)).find((x) => x.date === today)
  if (!e || hour < e.hour) return null
  if (s.adventure.encounters.some((x) => x.date === today)) return null
  if (today < dateKey(new Date(s.createdAt))) return null
  return e
}

export function answerEncounter(s: GameState, today: string, hour: number, done: boolean): GameState {
  const e = activeEncounter(s, today, hour)
  if (!e) return s
  let next = setAdv(s, { encounters: [...s.adventure.encounters, { date: today, defId: e.def.id, status: done ? 'done' : 'skipped' }] })
  if (done) next = pay(next, `encounter:${today}`, e.def.xp, e.def.stats, goldFor(e.def.xp), today)
  return next
}

// ----- Monthly boss -----

export function bossFor(month: string): BossDef {
  const [y, m] = month.split('-').map(Number)
  return BOSSES[(y * 12 + m) % BOSSES.length]
}

/** Damage dealt this month: every XP earned hits once, XP in the boss's weak stat hits twice. */
export function bossDamage(s: GameState, month: string, now: Snapshot = snapshot(s)): number {
  const boss = bossFor(month)
  const gained = gainedSince(s.adventure.monthSnaps[month], now)
  return STAT_KEYS.reduce((sum, k) => sum + gained[k] * (k === boss.weak ? 2 : 1), 0)
}

// ----- Dungeons -----

/** Days of a run (start..start+days-1) with whether each was met. */
export function dungeonDays(s: GameState, run: DungeonRun): Array<{ date: string; met: boolean }> {
  const def = DUNGEONS.find((d) => d.id === run.defId)
  if (!def) return []
  return Array.from({ length: def.days }, (_, i) => {
    const date = addDays(run.start, i)
    return { date, met: def.check(s, date) }
  })
}

export function activeDungeon(s: GameState): DungeonRun | null {
  return s.adventure.dungeons.find((d) => d.status === 'active') ?? null
}

export function enterDungeon(s: GameState, today: string, defId: string): GameState {
  if (activeDungeon(s) || !DUNGEONS.some((d) => d.id === defId)) return s
  return setAdv(s, { dungeons: [...s.adventure.dungeons, { id: runId('dg'), defId, start: today, status: 'active' }] })
}

export function abandonDungeon(s: GameState, today: string): GameState {
  return setAdv(s, { dungeons: s.adventure.dungeons.map((d) => (d.status === 'active' ? { ...d, status: 'failed', end: today } : d)) })
}

// ----- Big challenges -----

export function challengeDef(id: string) {
  return CHALLENGES.find((c) => c.id === id)
}

/** Does this day count toward a day-based challenge? */
export function challengeDayMet(s: GameState, run: ChallengeRun, date: string): boolean | 'paused' {
  const day = s.days[date]
  if (run.defId === 'no-junk-30') {
    return run.ticks.includes(date) || s.rewards.cheatMealDates.includes(date) || !!day?.quests.some((q) => q.defId === 'no-junk' && q.done)
  }
  if (run.defId === 'discipline-75') {
    if (day?.condition === 'sick') return 'paused'
    return !!day && isCleared(day)
  }
  return false
}

/** Progress: counted days (or books) toward the length. */
export function challengeProgress(s: GameState, run: ChallengeRun, today: string): number {
  if (run.defId === 'book-month') return run.ticks.length
  let n = 0
  for (let d = run.start; d <= today; d = addDays(d, 1)) if (challengeDayMet(s, run, d) === true) n++
  return n
}

export function startChallenge(s: GameState, today: string, defId: string): GameState {
  if (!challengeDef(defId) || s.adventure.challenges.some((c) => c.defId === defId && c.status === 'active')) return s
  return setAdv(s, { challenges: [...s.adventure.challenges, { id: runId('ch'), defId, start: today, status: 'active', ticks: [] }] })
}

export function quitChallenge(s: GameState, today: string, id: string): GameState {
  return setAdv(s, { challenges: s.adventure.challenges.map((c) => (c.id === id && c.status === 'active' ? { ...c, status: 'failed', end: today } : c)) })
}

/** Mark today clean (no-junk) or this month's book finished. */
export function tickChallenge(s: GameState, today: string, id: string): GameState {
  const run = s.adventure.challenges.find((c) => c.id === id && c.status === 'active')
  if (!run) return s
  const mark = run.defId === 'book-month' ? monthOf(today) : today
  if (run.ticks.includes(mark) || run.defId === 'discipline-75') return s
  let next = setAdv(s, { challenges: s.adventure.challenges.map((c) => (c.id === id ? { ...c, ticks: [...c.ticks, mark] } : c)) })
  if (run.defId === 'book-month') next = pay(next, `book:${mark}`, BOOK_XP, ['INT'], goldFor(BOOK_XP), today)
  return next
}

// ----- Weekly goals -----

export const GOAL_OPTIONS: Array<{ kind: WeeklyGoalKind; label: (n: number) => string; targets: number[] }> = [
  { kind: 'clears', label: (n) => `Clear every quest on ${n} days`, targets: [3, 5, 7] },
  { kind: 'xp', label: (n) => `Earn ${n} XP`, targets: [500, 800, 1200] },
  { kind: 'workouts', label: (n) => `Work out ${n} times`, targets: [2, 3, 5] },
  { kind: 'checkins', label: (n) => `Check in ${n} days`, targets: [5, 6, 7] },
  { kind: 'sleep', label: (n) => `Log sleep ${n} nights`, targets: [4, 5, 7] },
]
export const GOAL_REWARD = { xp: 50, gold: 100 }

const weekDates = (week: string) => Array.from({ length: 7 }, (_, i) => addDays(week, i))

/** How far along a weekly goal is. `end` is the snapshot at the end of the week (or now). */
export function goalProgress(s: GameState, week: string, goal: WeeklyGoal, end: Snapshot = snapshot(s)): number {
  const dates = weekDates(week)
  switch (goal.kind) {
    case 'clears':
      return dates.filter((d) => s.days[d] && isCleared(s.days[d])).length
    case 'checkins':
      return dates.filter((d) => s.days[d]).length
    case 'workouts':
      return s.body.workouts.filter((w) => w.date >= week && w.date <= dates[6]).length
    case 'sleep':
      return s.body.sleep.filter((x) => x.date >= week && x.date <= dates[6]).length
    case 'xp': {
      const start = s.adventure.weekSnaps[week]
      return start ? Math.max(0, end.totalXp - start.totalXp) : 0
    }
  }
}

export function setWeeklyGoal(s: GameState, today: string, kind: WeeklyGoalKind, target: number): GameState {
  const week = weekStart(today)
  if (s.adventure.goals[week]?.result) return s // can't change a goal that's already decided
  return setAdv(s, { goals: { ...s.adventure.goals, [week]: { kind, target } } })
}

// ----- Weekly recap -----

export interface Recap {
  week: string
  xp: number
  statXp: Record<StatKey, number>
  questsDone: number
  daysCleared: number
  checkins: number
  moods: number[] // count per mood 1..5
  avgMood: number | null
  topTags: string[]
  workouts: number
  avgSleep: number | null
  spent: number
  encounters: number
}

/** A week's recap. XP comes from the week's snapshots when both ends exist, otherwise from quests. */
export function weeklyRecap(s: GameState, week: string): Recap {
  const dates = weekDates(week)
  const last = dates[6]
  const days = dates.map((d) => s.days[d]).filter(Boolean)
  const from = s.adventure.weekSnaps[week]
  const to = s.adventure.weekSnaps[addDays(week, 7)] ?? (dateKey() <= addDays(last, 1) ? snapshot(s) : undefined)
  const questXp = days.reduce((sum, d) => sum + d.quests.reduce((a, q) => a + q.awarded, 0) + d.clearBonusAwarded, 0)
  const statXp = from && to ? gainedSince(from, to) : (Object.fromEntries(STAT_KEYS.map((k) => [k, 0])) as Record<StatKey, number>)
  const moods = [0, 0, 0, 0, 0]
  const tags: Record<string, number> = {}
  for (const d of days) {
    if (d.mood) moods[d.mood - 1]++
    for (const t of d.tags) tags[t] = (tags[t] ?? 0) + 1
  }
  const moodCount = moods.reduce((a, b) => a + b, 0)
  const sleeps = s.body.sleep.filter((x) => x.date >= week && x.date <= last)
  return {
    week,
    xp: from && to ? Math.max(0, to.totalXp - from.totalXp) : questXp,
    statXp,
    questsDone: days.reduce((a, d) => a + d.quests.filter((q) => q.done).length, 0),
    daysCleared: days.filter(isCleared).length,
    checkins: days.length,
    moods,
    avgMood: moodCount ? moods.reduce((a, n, i) => a + n * (i + 1), 0) / moodCount : null,
    topTags: Object.entries(tags).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t),
    workouts: s.body.workouts.filter((w) => w.date >= week && w.date <= last).length,
    avgSleep: sleeps.length ? sleeps.reduce((a, x) => a + x.hours, 0) / sleeps.length : null,
    spent: s.money.expenses.filter((e) => e.date >= week && e.date <= last).reduce((a, e) => a + e.amount, 0),
    encounters: s.adventure.encounters.filter((e) => e.status === 'done' && e.date >= week && e.date <= last).length,
  }
}

// ----- Records -----

export function records(s: GameState) {
  const all = Object.values(s.days)
  const bestLift = s.body.workouts.reduce((best, w) => {
    if (!hasStrength(w)) return best
    for (const e of w.entries) for (const set of e.sets) if (set.weight > best.weight) best = { weight: set.weight, exercise: e.exercise }
    return best
  }, { weight: 0, exercise: '' })
  return {
    bestStreak: s.bestStreak,
    totalXp: s.totalXp,
    questsDone: all.reduce((a, d) => a + d.quests.filter((q) => q.done).length, 0),
    daysCleared: all.filter(isCleared).length,
    checkins: all.length,
    workouts: s.body.workouts.length,
    cardioMinutes: s.body.workouts.reduce((a, w) => a + cardioMinutes(w), 0),
    bestLift,
    longestSleep: s.body.sleep.reduce((a, x) => Math.max(a, x.hours), 0),
    saved: s.money.goals.reduce((a, g) => a + g.saved, 0),
    debtsCleared: s.money.debts.filter((d) => d.startBalance > 0 && d.balance <= 0).length,
    bosses: Object.values(s.adventure.bosses).filter((b) => b === 'defeated').length,
    dungeons: s.adventure.dungeons.filter((d) => d.status === 'cleared').length,
    challenges: s.adventure.challenges.filter((c) => c.status === 'done').length,
    encounters: s.adventure.encounters.filter((e) => e.status === 'done').length,
    loot: s.rewards.claimed.filter((k) => k.startsWith('drop:')).length,
  }
}

// ----- Checks that run after every change and at the start of each day -----

/**
 * Live checks: boss defeated, dungeon cleared, challenge finished, weekly goal and event bonus
 * hit, season trophy, achievements. Returns the same object if nothing changed.
 */
export function checkAdventure(s: GameState, today: string): GameState {
  if (!s.profile) return s
  let next = takeSnapshots(s, today)
  const month = monthOf(today)
  const week = weekStart(today)

  // Boss
  const boss = bossFor(month)
  if (!next.adventure.bosses[month] && next.adventure.monthSnaps[month] && bossDamage(next, month) >= boss.hp) {
    next = setAdv(next, { bosses: { ...next.adventure.bosses, [month]: 'defeated' } })
    next = pay(next, `boss:${month}`, 200, [boss.weak], 400, today)
    next = giveLoot(next, 'double-xp', `Defeated ${boss.name}`, today, `boss-loot:${month}`)
    next = notify(next, { kind: 'event', title: `Boss defeated: ${boss.name}`, detail: '+200 XP, 400 Gold and a Double XP Scroll.' })
  }

  // Dungeon: cleared once every day is met
  const run = activeDungeon(next)
  if (run) {
    const def = DUNGEONS.find((d) => d.id === run.defId)!
    if (dungeonDays(next, run).every((d) => d.met)) {
      next = setAdv(next, { dungeons: next.adventure.dungeons.map((d) => (d.id === run.id ? { ...d, status: 'cleared', end: today } : d)) })
      next = pay(next, `dungeon:${run.id}`, def.xp, def.stats, def.gold, today)
      next = giveLoot(next, 'streak-shield', `Cleared ${def.name}`, today, `dungeon-loot:${run.id}`)
      next = notify(next, { kind: 'event', title: `Dungeon cleared: ${def.name}`, detail: `+${def.xp} XP, ${def.gold} Gold and a Streak Shield.` })
    }
  }

  // Challenges finished
  for (const c of next.adventure.challenges) {
    const def = challengeDef(c.defId)
    if (c.status !== 'active' || !def || challengeProgress(next, c, today) < def.length) continue
    next = setAdv(next, { challenges: next.adventure.challenges.map((x) => (x.id === c.id ? { ...x, status: 'done', end: today } : x)) })
    next = pay(next, `challenge:${c.id}`, def.xp, def.stats, def.gold, today)
    next = notify(next, { kind: 'event', title: `Challenge complete: ${def.name}`, detail: `+${def.xp} XP and ${def.gold} Gold. Legendary.` })
  }

  // Weekly goal
  const goal = next.adventure.goals[week]
  if (goal && !goal.result && goalProgress(next, week, goal) >= goal.target) {
    next = setAdv(next, { goals: { ...next.adventure.goals, [week]: { ...goal, result: 'won' } } })
    next = pay(next, `goal:${week}`, GOAL_REWARD.xp, ['DIS'], GOAL_REWARD.gold, today)
    next = notify(next, { kind: 'event', title: 'Weekly goal reached', detail: `+${GOAL_REWARD.xp} DIS XP and ${GOAL_REWARD.gold} Gold.` })
  }

  // Weekly event bonus
  const event = weeklyEvent(today)
  if (!next.adventure.claimed.includes(`event:${week}`) && gainedSince(next.adventure.weekSnaps[week], snapshot(next))[event.stat] >= event.goal && next.adventure.weekSnaps[week]) {
    next = pay(next, `event:${week}`, 0, [event.stat], 150, today)
    next = notify(next, { kind: 'event', title: `${event.name} bonus`, detail: `You earned ${event.goal}+ ${event.stat} XP this week. +150 Gold.` })
  }

  // Season trophy
  const season = seasonFor(today)
  const sKey = seasonKey(today)
  if (!next.adventure.achievements[`season:${sKey}`]) {
    const cleared = Object.values(next.days).filter((d) => seasonKey(d.date) === sKey && isCleared(d)).length
    if (cleared >= SEASON_CLEARS) {
      next = setAdv(next, { achievements: { ...next.adventure.achievements, [`season:${sKey}`]: today } })
      next = { ...next, gold: next.gold + 300 }
      next = notify(next, { kind: 'achievement', title: `Season trophy: ${season.name}`, detail: `${SEASON_CLEARS} days cleared this season. +300 Gold. See it in Records.` })
    }
  }

  // Achievements
  for (const a of ACHIEVEMENTS) {
    if (next.adventure.achievements[a.id] || !a.check(next)) continue
    next = setAdv({ ...next, gold: next.gold + ACHIEVEMENT_GOLD }, { achievements: { ...next.adventure.achievements, [a.id]: today } })
    next = notify(next, { kind: 'achievement', title: `Achievement: ${a.name}`, detail: `${a.how}. +${ACHIEVEMENT_GOLD} Gold.` })
  }

  return next
}

/** Remember totals the first time a week or month is seen (the start line for XP this week/month). */
function takeSnapshots(s: GameState, today: string): GameState {
  const week = weekStart(today)
  const month = monthOf(today)
  if (s.adventure.weekSnaps[week] && s.adventure.monthSnaps[month]) return s
  const snap = snapshot(s)
  return setAdv(s, {
    weekSnaps: s.adventure.weekSnaps[week] ? s.adventure.weekSnaps : { ...s.adventure.weekSnaps, [week]: snap },
    monthSnaps: s.adventure.monthSnaps[month] ? s.adventure.monthSnaps : { ...s.adventure.monthSnaps, [month]: snap },
  })
}

/**
 * Start-of-day rules: dungeons and challenges with a missed day end, past weekly goals are
 * marked missed, and a past month's boss that survived escapes.
 */
export function settleAdventure(s: GameState, today: string): GameState {
  if (!s.profile) return s
  // Run the live checks first so anything finished yesterday still counts.
  let next = checkAdventure(s, addDays(today, -1))
  const adv = next.adventure

  const dungeons = adv.dungeons.map((run) => {
    if (run.status !== 'active') return run
    const missed = dungeonDays(next, run).find((d) => d.date < today && !d.met)
    return missed ? { ...run, status: 'failed' as const, end: missed.date } : run
  })

  const challenges = adv.challenges.map((run) => {
    if (run.status !== 'active') return run
    if (run.defId === 'book-month') {
      // Every full month since the start needs a book.
      for (let m = monthOf(run.start); m < monthOf(today); m = monthOf(addDays(`${m}-28`, 7))) {
        if (!run.ticks.includes(m)) return { ...run, status: 'failed' as const, end: today }
      }
      return run
    }
    for (let d = run.start; d < today; d = addDays(d, 1)) {
      if (challengeDayMet(next, run, d) === false) return { ...run, status: 'failed' as const, end: d }
    }
    return run
  })

  const goals = { ...adv.goals }
  for (const [week, g] of Object.entries(goals)) {
    if (!g.result && daysBetween(week, today) >= 7) goals[week] = { ...g, result: 'missed' }
  }

  const bosses = { ...adv.bosses }
  for (const month of Object.keys(adv.monthSnaps)) {
    if (month < monthOf(today) && !bosses[month]) bosses[month] = 'escaped'
  }

  for (const run of dungeons) {
    if (run.status === 'failed' && adv.dungeons.find((d) => d.id === run.id)?.status === 'active') {
      next = notify(next, { kind: 'event', title: `${DUNGEONS.find((d) => d.id === run.defId)?.name ?? 'Dungeon'} collapsed`, detail: 'A day was missed. Rest up and try another run.' })
    }
  }

  next = setAdv(next, { dungeons, challenges, goals, bosses })
  return checkAdventure(next, today)
}

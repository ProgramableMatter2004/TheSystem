// The daily loop: building today's quest list from the check-in,
// and settling past days (streaks and penalties).
import type { BodyPart, Condition, DayLog, GameState, Mood, QuestDef, QuestInstance } from './types'
import { MENTAL_QUESTS, PENALTY_QUESTS, RECOVERY_QUESTS, SLEEP_EARLY_QUEST, STANDARD_QUESTS } from '../data/questPool'
import { sleepRange } from './body'
import { seededRandom, weightedPick } from './random'
import { addDays, monthOf } from './dates'

export const MOOD_LABELS: Record<Mood, string> = { 1: 'Rough', 2: 'Low', 3: 'Okay', 4: 'Good', 5: 'Great' }

export const MOOD_TAGS = ['Anxious', 'Stressed', 'Angry', 'Sad', 'Tired', 'Calm', 'Motivated', 'Grateful'] as const

/** XP multiplier for the day. Sick days earn a quarter. */
export function xpMultiplier(condition: Condition): number {
  return condition === 'sick' ? 0.25 : 1
}

export interface CheckIn {
  mood: Mood
  tags: string[]
  condition: Condition
  injuredPart?: BodyPart
}

function toInstance(def: QuestDef, date: string, n: number): QuestInstance {
  return {
    uid: `${date}-${n}-${def.id}`,
    defId: def.id,
    title: def.title,
    detail: def.detail,
    kind: def.kind,
    category: def.category,
    stats: def.stats,
    xp: def.xp,
    done: false,
    awarded: 0,
  }
}

/** Which mental "helps" tags today's mood and tags point to. */
function needsFrom(checkIn: CheckIn): Set<string> {
  const needs = new Set<string>()
  const tags = checkIn.tags.map((t) => t.toLowerCase())
  if (tags.includes('anxious') || tags.includes('stressed')) needs.add('anxiety')
  if (tags.includes('angry')) needs.add('anger')
  if (tags.includes('sad') || tags.includes('tired') || checkIn.mood <= 2) needs.add('low')
  return needs
}

/** How strongly to favor a quest given today's mood. */
function moodWeight(def: QuestDef, mood: Mood): number {
  if (mood <= 2) return def.difficulty === 'hard' ? 0 : def.gentle ? 2 : 1 // rough day: calm it down
  if (mood === 3) return def.difficulty === 'hard' ? 0.6 : 1
  return def.difficulty === 'hard' ? 2.5 : def.difficulty === 'easy' ? 0.5 : 1 // good day: push harder
}

/** Lower the odds of two quests from the same category on one day. */
function spreadCategories(picker: (exclude: Set<string>) => QuestDef | undefined, count: number): QuestDef[] {
  const chosen: QuestDef[] = []
  const usedCategories = new Set<string>()
  const usedIds = new Set<string>()
  while (chosen.length < count) {
    const next = picker(new Set([...usedIds, ...usedCategories]))
    if (!next) break
    chosen.push(next)
    usedIds.add(next.id)
    usedCategories.add(`cat:${next.category}`)
  }
  return chosen
}

/**
 * Freshness: quests handed out in the last few days are less likely to come back, so each day
 * feels new while favorites still rotate in now and then.
 * Yesterday's quests are 10x less likely, 2 days ago 3x less, 3 days ago a bit less.
 */
export const RECENT_WEIGHTS = [0.1, 0.35, 0.7]

/** Quest id -> how many days ago it was last handed out (1 = yesterday), for the last 3 days. */
export function recentQuests(state: GameState, date: string): Map<string, number> {
  const recent = new Map<string, number>()
  for (let ago = RECENT_WEIGHTS.length; ago >= 1; ago--) {
    for (const q of state.days[addDays(date, -ago)]?.quests ?? []) recent.set(q.defId, ago)
  }
  return recent
}

export function generateQuests(state: GameState, date: string, checkIn: CheckIn): QuestInstance[] {
  const rand = seededRandom(`${date}|${checkIn.mood}|${checkIn.condition}|${checkIn.tags.join(',')}`)
  const { condition, injuredPart, mood } = checkIn
  const sick = condition === 'sick'
  const resting = condition === 'rest' || sick

  let count = Math.min(5, Math.max(3, state.settings.questsPerDay))
  if (mood === 5 && !resting) count = Math.min(5, count + 1)
  if (sick) count = 2

  const custom = state.customQuests
  const hidden = new Set(state.settings.hiddenQuests ?? [])
  const recent = recentQuests(state, date)
  const freshness = (d: QuestDef) => {
    const ago = recent.get(d.id)
    return ago ? RECENT_WEIGHTS[ago - 1] : 1
  }
  const usable = (d: QuestDef) => {
    if (hidden.has(d.id)) return false
    if (condition === 'injured' && injuredPart && d.bodyPart === injuredPart) return false
    if (resting && d.physical) return false
    if (sick && !d.gentle) return false
    return true
  }

  // --- Standard (body & life) quests ---
  let standardPool = [...STANDARD_QUESTS, ...custom.filter((c) => c.kind === 'standard')]
  if (resting) standardPool = [...standardPool, ...RECOVERY_QUESTS]
  standardPool = standardPool.filter(usable)

  const pickStandard = (exclude: Set<string>) =>
    weightedPick(
      standardPool.filter((d) => !exclude.has(d.id)),
      (d) => {
        let w = moodWeight(d, sick ? 1 : mood)
        if (exclude.has(`cat:${d.category}`)) w *= 0.15
        if (resting && d.recovery) w *= 4 // make sure recovery quests show up
        if (d.custom) w *= 1.5 // the Player's own quests come up a bit more often
        return w * freshness(d)
      },
      1,
      rand,
    )[0]
  const standard = spreadCategories(pickStandard, count)

  // Slept short last night (below the healthy range for your age)? Swap one quest for an earlier bedtime.
  const lastNight = state.body?.sleep.find((x) => x.date === date)
  if (lastNight && lastNight.hours < sleepRange(state.profile?.age ?? 30).low && !standard.some((d) => d.id === 'bed-on-time')) {
    standard.splice(Math.max(0, standard.length - 1), 1, SLEEP_EARLY_QUEST)
  }

  // --- Mental quests: same number as standard ---
  const needs = needsFrom(checkIn)
  const mentalPool = [...MENTAL_QUESTS, ...custom.filter((c) => c.kind === 'mental')].filter(
    (d) => (sick || mood <= 2 ? d.gentle || d.custom : true) && usable(d),
  )
  const pickMental = (exclude: Set<string>) =>
    weightedPick(
      mentalPool.filter((d) => !exclude.has(d.id)),
      (d) => {
        let w = moodWeight(d, sick ? 1 : mood)
        if (d.helps?.some((h) => needs.has(h))) w *= 3
        if (exclude.has(`cat:${d.category}`)) w *= 0.3
        if (d.custom) w *= 1.5
        return w * freshness(d)
      },
      1,
      rand,
    )[0]
  const mental = spreadCategories(pickMental, standard.length)

  // --- Penalties owed from a missed day (never on sick days) ---
  const penalties = sick
    ? []
    : state.pendingPenalties.map((p) =>
        condition === 'injured' && p.bodyPart === injuredPart ? PENALTY_QUESTS.find((x) => !x.physical)! : p,
      )

  return [...penalties, ...standard, ...mental].map((d, i) => toInstance(d, date, i))
}

/** Penalty for a missed day. Picked by date so it's stable. */
export function penaltyFor(date: string): QuestDef {
  const rand = seededRandom(`penalty|${date}`)
  return PENALTY_QUESTS[Math.floor(rand() * PENALTY_QUESTS.length)]
}

export function isCleared(day: DayLog): boolean {
  return day.quests.length > 0 && day.quests.every((q) => q.done)
}

export function sickDaysThisMonth(state: GameState, today: string): number {
  const month = monthOf(today)
  return Object.values(state.days).filter((d) => d.condition === 'sick' && monthOf(d.date) === month).length
}

const MAX_PENDING_PENALTIES = 2

/**
 * Close out every past day that hasn't been settled yet.
 * - Sick days: streak frozen, no penalty.
 * - Cleared days: nothing to do (the streak was counted when the last quest was checked off).
 * - Missed quests, or a day with no check-in at all: streak resets and a penalty is owed.
 */
export function settlePastDays(state: GameState, today: string): GameState {
  const pending = [...state.pendingPenalties]
  let streak = state.streak
  const days = { ...state.days }
  let rewards = state.rewards

  const owe = (date: string) => {
    if (streak > 0 && rewards.loot['streak-shield'] > 0) {
      // A Streak Shield takes the hit: the streak survives (the penalty still comes).
      rewards = {
        ...rewards,
        loot: { ...rewards.loot, 'streak-shield': rewards.loot['streak-shield'] - 1 },
        shieldDates: [...rewards.shieldDates, date],
        notices: [...rewards.notices, { id: `shield-${date}`, kind: 'loot' as const, title: 'Streak Shield used', detail: `You missed ${date}. The shield broke, but your ${streak}-day streak lives.` }],
      }
    } else {
      if (streak > 0 && !rewards.claimed.includes('streak-lost')) rewards = { ...rewards, claimed: [...rewards.claimed, 'streak-lost'] }
      streak = 0
    }
    if (pending.length < MAX_PENDING_PENALTIES) pending.push(penaltyFor(date))
  }

  // Days the Player checked in but didn't settle yet.
  for (const day of Object.values(days).sort((a, b) => a.date.localeCompare(b.date))) {
    if (day.date >= today || day.settled) continue
    if (day.condition !== 'sick' && !isCleared(day)) owe(day.date)
    days[day.date] = { ...day, settled: true }
  }

  // Days skipped entirely (no check-in) since the Player last opened the app.
  // Only counts once Awakening is done; one penalty covers any gap.
  if (state.lastSeenDate && state.lastSeenDate < today) {
    let missedAny = false
    for (let d = state.lastSeenDate; d < today; d = addDays(d, 1)) {
      if (!days[d]) missedAny = true
    }
    if (missedAny) owe(addDays(today, -1))
  }

  return { ...state, days, streak, pendingPenalties: pending, lastSeenDate: today, rewards }
}

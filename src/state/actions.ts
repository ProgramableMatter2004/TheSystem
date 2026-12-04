// Every change to the game state goes through one of these functions.
// Each takes the current state and returns a NEW state (it never edits the old one),
// which keeps React happy and makes the rules easy to test.
import type { CheckIn } from '../game/daily'
import { generateQuests, isCleared, xpMultiplier } from '../game/daily'
import { MAX_LEVEL, higherRank, levelFromXp, rankFromProgress } from '../game/progression'
import { emptyStatXp } from '../game/stats'
import { PENALTY_QUESTS } from '../data/questPool'
import { SHOP_ITEMS } from '../data/shop'
import type { GameState, Profile, QuestDef, Settings, StatKey } from '../game/types'
import { newMoney } from '../game/money'
import { newBody } from '../game/body'
import { newFood } from '../game/food'
import { dateKey } from '../game/dates'
import { clearDayLoot, newRewards, xpBoost } from '../game/rewards'
import { COSMETICS } from '../data/cosmetics'
import { newAdventure } from '../game/adventure'
import { newHabits } from '../game/habits'
import { newJournal } from '../game/journal'
import { newReminders } from '../game/reminders'

export const CHECK_IN_XP = 5 // SPR XP for checking in
export const DAILY_CLEAR_XP = 25 // DIS XP for clearing every quest

/** Gold paid for XP earned: 1 Gold per 5 XP. The daily clear bonus pays double. */
export function goldFor(xp: number): number {
  return Math.round(xp / 5)
}
const addGold = (s: GameState, amount: number): GameState => ({ ...s, gold: Math.max(0, s.gold + amount) })

export const DEFAULT_SETTINGS: Settings = {
  unlockMode: 'all', // Boss's build: everything open from day one
  questsPerDay: 3,
  sickDayCap: 7,
  homeView: 'radar',
  hiddenQuests: [],
}

export function newGame(now = new Date()): GameState {
  return {
    version: 1,
    createdAt: now.toISOString(),
    profile: null,
    settings: { ...DEFAULT_SETTINGS },
    totalXp: 0,
    statXp: emptyStatXp(),
    rank: 'E',
    streak: 0,
    bestStreak: 0,
    days: {},
    customQuests: [],
    pendingPenalties: [],
    lastSeenDate: null,
    ascended: false,
    gold: 0,
    owned: [],
    money: newMoney(dateKey(now)),
    body: newBody(),
    food: newFood(),
    rewards: newRewards(),
    adventure: newAdventure(),
    habits: newHabits(),
    journal: newJournal(),
    reminders: newReminders(),
  }
}

/** Split XP across a quest's stats: 100% for one stat, 60/40 for two. */
export function splitXp(xp: number, stats: StatKey[]): Partial<Record<StatKey, number>> {
  if (stats.length === 1) return { [stats[0]]: xp }
  const first = Math.round(xp * 0.6)
  return { [stats[0]]: first, [stats[1]]: xp - first }
}

/**
 * Give XP for something the Player did. Positive XP gets boosted by the active title's perk and
 * a Double XP Scroll (see game/rewards.ts). Returns the new state.
 */
export function grantXp(state: GameState, xp: number, stats: StatKey[], today = dateKey()): GameState {
  return applyXp(state, xp > 0 ? Math.round(xp * xpBoost(state, stats, today)) : xp, stats)
}

/** XP a quest pays if checked off now: day condition (sick = 1/4), title perk and Double XP. */
export function questAward(state: GameState, today: string, q: { xp: number; stats: StatKey[] }): number {
  const day = state.days[today]
  return Math.max(1, Math.round(q.xp * xpMultiplier(day?.condition ?? 'normal') * xpBoost(state, q.stats, today)))
}

/** Add (or with a negative amount, remove) exactly this much XP, then re-check rank. */
export function applyXp(state: GameState, xp: number, stats: StatKey[]): GameState {
  const statXp = { ...state.statXp }
  for (const [key, amount] of Object.entries(splitXp(xp, stats)) as [StatKey, number][]) {
    statXp[key] = Math.max(0, statXp[key] + amount)
  }
  const totalXp = Math.max(0, state.totalXp + xp)
  const rank = higherRank(state.rank, rankFromProgress(totalXp, statXp))
  // Ascension: rank S at level 100. Once earned it is never taken away.
  const ascended = state.ascended || (rank === 'S' && levelFromXp(totalXp).level >= MAX_LEVEL)
  return { ...state, totalXp, statXp, rank, ascended }
}

export function completeAwakening(state: GameState, profile: Profile, today: string): GameState {
  // Start the Money tab with the savings goal from Awakening.
  return { ...state, profile, lastSeenDate: today, money: newMoney(today, profile.savingsGoal) }
}

export function updateProfile(state: GameState, profile: Profile): GameState {
  return { ...state, profile }
}

export function updateSettings(state: GameState, patch: Partial<Settings>): GameState {
  return { ...state, settings: { ...state.settings, ...patch } }
}

/** Morning check-in: record mood and condition, then roll today's quests. */
export function checkIn(state: GameState, today: string, input: CheckIn): GameState {
  const existing = state.days[today]
  // Re-doing a check-in is allowed only before any quest is completed.
  if (existing && existing.quests.some((q) => q.done)) return state

  // On a redo, put back any penalties that were already moved onto today's list.
  const owed = existing
    ? existing.quests.flatMap((q) => PENALTY_QUESTS.filter((p) => p.id === q.defId))
    : []
  const quests = generateQuests({ ...state, pendingPenalties: [...owed, ...state.pendingPenalties] }, today, input)
  let next: GameState = {
    ...state,
    days: {
      ...state.days,
      [today]: {
        date: today,
        mood: input.mood,
        tags: input.tags,
        condition: input.condition,
        injuredPart: input.condition === 'injured' ? input.injuredPart : undefined,
        quests,
        clearBonusAwarded: 0,
        settled: false,
      },
    },
  }
  // Penalties are now on today's list (unless sick, then they wait).
  if (input.condition !== 'sick') next.pendingPenalties = []
  else if (owed.length) next.pendingPenalties = [...owed, ...state.pendingPenalties]
  if (!existing) next = grantXp(next, CHECK_IN_XP, ['SPR'], today)
  return next
}

/** Check or un-check a quest. Handles XP, the daily clear bonus and the streak. */
export function toggleQuest(state: GameState, today: string, uid: string): GameState {
  const day = state.days[today]
  if (!day) return state
  const quest = day.quests.find((q) => q.uid === uid)
  if (!quest) return state

  const wasCleared = isCleared(day)
  const mult = xpMultiplier(day.condition)
  const award = quest.done ? -quest.awarded : questAward(state, today, quest)
  const quests = day.quests.map((q) =>
    q.uid === uid ? { ...q, done: !q.done, awarded: q.done ? 0 : award } : q,
  )
  let next = applyXp(state, award, quest.stats)
  next = addGold(next, Math.sign(award) * goldFor(Math.abs(award)))
  let updatedDay = { ...day, quests }

  const nowCleared = isCleared(updatedDay)
  if (!wasCleared && nowCleared) {
    const bonus = Math.round(DAILY_CLEAR_XP * mult * xpBoost(state, ['DIS'], today))
    next = applyXp(next, bonus, ['DIS'])
    next = addGold(next, goldFor(bonus) * 2)
    updatedDay = { ...updatedDay, clearBonusAwarded: bonus }
    // Sick days freeze the streak: they neither add to it nor break it.
    if (day.condition !== 'sick') {
      const streak = next.streak + 1
      next = { ...next, streak, bestStreak: Math.max(next.bestStreak, streak) }
    }
    // A cleared day can drop loot (once per day, so re-checking can't farm it).
    next = clearDayLoot(next, today)
  } else if (wasCleared && !nowCleared) {
    next = applyXp(next, -day.clearBonusAwarded, ['DIS'])
    next = addGold(next, -goldFor(day.clearBonusAwarded) * 2)
    updatedDay = { ...updatedDay, clearBonusAwarded: 0 }
    if (day.condition !== 'sick') next = { ...next, streak: Math.max(0, next.streak - 1) }
  }

  return { ...next, days: { ...next.days, [today]: updatedDay } }
}

export function addCustomQuest(state: GameState, quest: Omit<QuestDef, 'id' | 'custom'>): GameState {
  const id = `custom-${Date.now().toString(36)}`
  return { ...state, customQuests: [...state.customQuests, { ...quest, id, custom: true }] }
}

export function removeCustomQuest(state: GameState, id: string): GameState {
  return { ...state, customQuests: state.customQuests.filter((q) => q.id !== id) }
}

/** Buy a shop item or cosmetic if the Player can afford it and doesn't own it yet. Earned-only items can't be bought. */
export function buyItem(state: GameState, id: string): GameState {
  const item = SHOP_ITEMS.find((i) => i.id === id) ?? COSMETICS.find((c) => c.id === id)
  if (!item || item.price === null || item.price <= 0 || state.owned.includes(id) || state.gold < item.price) return state
  return { ...state, gold: state.gold - item.price, owned: [...state.owned, id] }
}

/** Switch a built-in quest off (or back on) for future daily draws. */
export function toggleHiddenQuest(state: GameState, id: string): GameState {
  const hidden = state.settings.hiddenQuests ?? []
  return updateSettings(state, { hiddenQuests: hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id] })
}

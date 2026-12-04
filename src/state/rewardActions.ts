// Every change to loot, titles, cosmetics and real-life rewards goes through these functions
// (same pattern as actions.ts: take the state, return a NEW state).
import type { Equipped, GameState, LootId, RealReward } from '../game/types'
import { LOOT, notify, setRewards } from '../game/rewards'
import { COSMETICS, hasCosmetic, type CosmeticSlot } from '../data/cosmetics'
import { addExpense } from './moneyActions'
import { newId } from '../game/money'
import { toggleQuest } from './actions'

/** Quests a Cheat Meal Pass counts as done. */
export const CHEAT_MEAL_QUESTS = ['no-junk', 'no-soda', 'macros']

// ----- Loot -----

/** Buy one more of a loot item with Gold. */
export function buyLoot(s: GameState, id: LootId): GameState {
  const price = LOOT[id].price
  if (s.gold < price) return s
  return setRewards({ ...s, gold: s.gold - price }, { loot: { ...s.rewards.loot, [id]: s.rewards.loot[id] + 1 } })
}

/** Read a Double XP Scroll: everything earned for the rest of today pays double. */
export function activateDoubleXp(s: GameState, today: string): GameState {
  if (s.rewards.loot['double-xp'] < 1 || s.rewards.doubleXpDate === today) return s
  const next = setRewards(s, { loot: { ...s.rewards.loot, 'double-xp': s.rewards.loot['double-xp'] - 1 }, doubleXpDate: today })
  return notify(next, { kind: 'loot', title: 'Double XP active', detail: 'Every XP you earn until midnight is doubled.' })
}

/**
 * Use a Cheat Meal Pass: today's calorie check counts as on target, and no-junk / no-soda /
 * calorie quests on today's list are completed. Needs today's check-in first.
 */
export function activateCheatMeal(s: GameState, today: string): GameState {
  if (s.rewards.loot['cheat-meal'] < 1 || s.rewards.cheatMealDates.includes(today) || !s.days[today]) return s
  let next = setRewards(s, {
    loot: { ...s.rewards.loot, 'cheat-meal': s.rewards.loot['cheat-meal'] - 1 },
    cheatMealDates: [...s.rewards.cheatMealDates, today],
  })
  for (const q of next.days[today].quests) {
    if (CHEAT_MEAL_QUESTS.includes(q.defId) && !q.done) next = toggleQuest(next, today, q.uid)
  }
  return notify(next, { kind: 'loot', title: 'Cheat Meal Pass used', detail: 'Enjoy it. Today still counts as on track.' })
}

// ----- Titles and cosmetics -----

export function setTitle(s: GameState, id: string | null): GameState {
  if (id && !s.rewards.titles.includes(id)) return s
  return setRewards(s, { activeTitle: id })
}

/** Wear a cosmetic. Only works if the Player has it. Theme 'auto' = blue, or Ascension once earned. */
export function equip(s: GameState, slot: CosmeticSlot, id: string): GameState {
  if (!(slot === 'theme' && id === 'auto')) {
    const c = COSMETICS.find((x) => x.id === id && x.slot === slot)
    if (!c || !hasCosmetic(s, c)) return s
  }
  return setRewards(s, { equipped: { ...s.rewards.equipped, [slot]: id } })
}

export function setSound(s: GameState, on: boolean): GameState {
  return setRewards(s, { equipped: { ...s.rewards.equipped, sound: on } as Equipped })
}

export function dismissNotice(s: GameState, id: string): GameState {
  return setRewards(s, { notices: s.rewards.notices.filter((n) => n.id !== id) })
}

// ----- Real-life rewards -----

export type NewRealReward = Omit<RealReward, 'id' | 'unlockedOn' | 'claimedOn' | 'expenseId'>

export function addRealReward(s: GameState, r: NewRealReward): GameState {
  if (!r.name.trim()) return s
  const reward: RealReward = { ...r, name: r.name.trim(), cost: Math.max(0, r.cost), id: newId('rw'), unlockedOn: null, claimedOn: null }
  return setRewards(s, { real: [...s.rewards.real, reward] })
}

export function removeRealReward(s: GameState, id: string): GameState {
  return setRewards(s, { real: s.rewards.real.filter((r) => r.id !== id) })
}

/** Treat yourself: mark it claimed and log the cost as spending (default category: Fun). */
export function claimRealReward(s: GameState, today: string, id: string, categoryId = 'fun'): GameState {
  const r = s.rewards.real.find((x) => x.id === id)
  if (!r || !r.unlockedOn || r.claimedOn) return s
  let next = s
  let expenseId: string | undefined
  if (r.cost > 0) {
    const cat = s.money.categories.some((c) => c.id === categoryId) ? categoryId : s.money.categories[0]?.id ?? 'other'
    next = addExpense(next, today, { date: today, amount: r.cost, categoryId: cat, note: `Reward: ${r.name}` })
    expenseId = next.money.expenses[next.money.expenses.length - 1]?.id
  }
  return setRewards(next, { real: next.rewards.real.map((x) => (x.id === id ? { ...x, claimedOn: today, expenseId } : x)) })
}

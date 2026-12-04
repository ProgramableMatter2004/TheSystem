// Feature unlocks.
// Boss's build uses unlockMode 'all', so everything is open.
// For public launch, 'gradual' opens features along the Awakening story path.
import type { GameState } from './types'
import { levelFromXp } from './progression'
import { daysBetween, dateKey } from './dates'

export type Feature = 'quests' | 'customQuests' | 'stats' | 'money' | 'fitness' | 'food' | 'shop'

/** Opens at Player level X *or* after day X, whichever comes first. */
const GRADUAL_RULES: Record<Feature, { level: number; day: number }> = {
  quests: { level: 1, day: 0 },
  stats: { level: 1, day: 0 },
  customQuests: { level: 3, day: 3 },
  money: { level: 5, day: 5 },
  fitness: { level: 8, day: 8 },
  food: { level: 12, day: 12 },
  shop: { level: 15, day: 15 },
}

export function isUnlocked(state: GameState, feature: Feature, today = dateKey()): boolean {
  if (state.settings.unlockMode === 'all') return true
  const rule = GRADUAL_RULES[feature]
  const level = levelFromXp(state.totalXp).level
  const day = daysBetween(dateKey(new Date(state.createdAt)), today)
  return level >= rule.level || day >= rule.day
}

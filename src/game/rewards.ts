// Rewards rules (round 4): loot, XP boosts from titles and scrolls, and everything that
// unlocks on its own (titles, earned themes, level-up loot, real-life reward milestones).
// Pure functions: they take the state and return a new one.
import type { GameState, LootId, Notice, RealReward, RewardsState, StatKey } from './types'
import { TITLES, titleById } from '../data/titles'
import { COSMETICS, SLOT_DEFAULT } from '../data/cosmetics'
import { levelFromXp, RANK_ORDER, statLevelFromXp } from './progression'
import { seededRandom } from './random'
import { adventureBoost } from './adventure'

export interface LootInfo {
  id: LootId
  name: string
  description: string
  /** Shop price in Gold. */
  price: number
}

export const LOOT: Record<LootId, LootInfo> = {
  'streak-shield': {
    id: 'streak-shield',
    name: 'Streak Shield',
    description: 'Used by itself the next time you miss a day: your streak survives. The penalty task still comes.',
    price: 300,
  },
  'double-xp': {
    id: 'double-xp',
    name: 'Double XP Scroll',
    description: 'Read it to double all XP you earn for the rest of today.',
    price: 250,
  },
  'cheat-meal': {
    id: 'cheat-meal',
    name: 'Cheat Meal Pass',
    description: 'Eat what you want today. Your calorie check counts as on target, and no-junk quests and challenges are not broken.',
    price: 150,
  },
}

export const LOOT_IDS = Object.keys(LOOT) as LootId[]

/** Chance that clearing every quest in a day drops loot. */
export const CLEAR_DROP_CHANCE = 0.4
/** Every this many levels pays a Double XP Scroll. */
export const LEVEL_LOOT_EVERY = 5
/** Every this many streak days pays a Streak Shield. */
export const STREAK_LOOT_EVERY = 7

export function newRewards(): RewardsState {
  return {
    loot: { 'streak-shield': 0, 'double-xp': 0, 'cheat-meal': 0 },
    doubleXpDate: null,
    cheatMealDates: [],
    shieldDates: [],
    drops: [],
    titles: [],
    activeTitle: null,
    equipped: { theme: SLOT_DEFAULT.theme, aura: SLOT_DEFAULT.aura, frame: SLOT_DEFAULT.frame, badge: SLOT_DEFAULT.badge, levelFx: SLOT_DEFAULT.levelFx, sound: true },
    real: [],
    notices: [],
    claimed: [],
  }
}

export const setRewards = (s: GameState, patch: Partial<RewardsState>): GameState => ({ ...s, rewards: { ...s.rewards, ...patch } })

/** Queue a pop-up. */
export function notify(s: GameState, n: Omit<Notice, 'id'>): GameState {
  const notice: Notice = { ...n, id: `n-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` }
  return setRewards(s, { notices: [...s.rewards.notices, notice].slice(-6) })
}

/**
 * How much to multiply positive XP by: the active title's perk, x2 on a Double XP day, the
 * weekly event and the season.
 * A title perk counts when the XP feeds the perk's stat.
 */
export function xpBoost(s: GameState, stats: StatKey[], today: string): number {
  let mult = 1
  const perk = titleById(s.rewards.activeTitle)?.perk
  if (perk && (perk.stat === 'ALL' || stats.includes(perk.stat))) mult *= 1 + perk.pct / 100
  if (s.rewards.doubleXpDate === today) mult *= 2
  // This week's event and the current season (game/adventure.ts).
  mult *= adventureBoost(stats, today)
  return mult
}

/** Give loot once per claim key. */
export function giveLoot(s: GameState, id: LootId, source: string, today: string, key: string): GameState {
  if (s.rewards.claimed.includes(key)) return s
  const r = s.rewards
  const next = setRewards(s, {
    loot: { ...r.loot, [id]: r.loot[id] + 1 },
    drops: [{ date: today, id, source }, ...r.drops].slice(0, 30),
    claimed: [...r.claimed, key, `drop:${key}`],
  })
  return notify(next, { kind: 'loot', title: `Loot: ${LOOT[id].name}`, detail: `${source}. ${LOOT[id].description}` })
}

/** A seeded roll for the daily clear. Same day = same result, so un-checking and re-checking can't re-roll. */
export function rollClearLoot(date: string): LootId | null {
  const rand = seededRandom(`loot|${date}`)
  if (rand() >= CLEAR_DROP_CHANCE) return null
  const roll = rand()
  return roll < 0.4 ? 'streak-shield' : roll < 0.75 ? 'double-xp' : 'cheat-meal'
}

/** Called when a day is fully cleared: maybe loot, and a Streak Shield every 7 streak days. */
export function clearDayLoot(s: GameState, today: string): GameState {
  let next = s
  const drop = rollClearLoot(today)
  if (drop) next = giveLoot(next, drop, 'Daily clear', today, `clear:${today}`)
  if (next.streak > 0 && next.streak % STREAK_LOOT_EVERY === 0) {
    next = giveLoot(next, 'streak-shield', `${next.streak}-day streak`, today, `streak:${next.streak}:${today}`)
  }
  return next
}

// ----- Real-life rewards -----

/** How close a real-life reward is: current value, target, and whether it's met. */
export function realProgress(s: GameState, r: RealReward): { current: number; target: number; met: boolean; label: string } {
  switch (r.kind) {
    case 'level': {
      const lv = levelFromXp(s.totalXp).level
      return { current: lv, target: r.target, met: lv >= r.target, label: `Level ${r.target}` }
    }
    case 'streak':
      return { current: s.bestStreak, target: r.target, met: s.bestStreak >= r.target, label: `${r.target}-day streak` }
    case 'rank': {
      const have = RANK_ORDER.indexOf(s.rank)
      const want = RANK_ORDER.indexOf(r.rank ?? 'D')
      return { current: have, target: want, met: have >= want, label: `Rank ${r.rank ?? 'D'}` }
    }
    case 'stat': {
      const lv = statLevelFromXp(s.statXp[r.stat ?? 'STR']).level
      return { current: lv, target: r.target, met: lv >= r.target, label: `${r.stat ?? 'STR'} level ${r.target}` }
    }
    case 'savings': {
      const g = s.money.goals.find((x) => x.id === r.goalId)
      return { current: g?.saved ?? 0, target: g?.target ?? 0, met: !!g && g.target > 0 && g.saved >= g.target, label: g ? `Fill "${g.name}"` : 'Savings goal (deleted)' }
    }
  }
}

/**
 * Everything that unlocks by itself. Runs after every change. Returns the same state object when
 * nothing new happened, so it's cheap.
 */
export function awardUnlocks(s: GameState, today: string): GameState {
  if (!s.profile) return s
  let next = s

  // Titles
  for (const t of TITLES) {
    if (next.rewards.titles.includes(t.id) || !t.check(next)) continue
    next = setRewards(next, { titles: [...next.rewards.titles, t.id] })
    next = notify(next, { kind: 'title', title: `Title earned: ${t.name}`, detail: t.perk ? `Wear it for +${t.perk.pct}% ${t.perk.stat === 'ALL' ? 'all' : t.perk.stat} XP.` : t.how })
  }

  // Earned-only cosmetics (Starfall, Eclipse, Crown of Eight...)
  for (const c of COSMETICS) {
    if (c.price !== null || next.owned.includes(c.id) || !c.earn?.check(next)) continue
    next = { ...next, owned: [...next.owned, c.id] }
    next = notify(next, { kind: 'theme', title: `Unlocked: ${c.name}`, detail: `${c.earn.label}. Equip it in the Shop under Gear.` })
  }

  // A Double XP Scroll every 5 levels
  const level = levelFromXp(next.totalXp).level
  for (let lv = LEVEL_LOOT_EVERY; lv <= level; lv += LEVEL_LOOT_EVERY) {
    next = giveLoot(next, 'double-xp', `Reached level ${lv}`, today, `level:${lv}`)
  }

  // Real-life reward milestones
  const real = next.rewards.real
  if (real.some((r) => !r.unlockedOn && realProgress(next, r).met)) {
    const unlocked = real.map((r) => (!r.unlockedOn && realProgress(next, r).met ? { ...r, unlockedOn: today } : r))
    for (const r of unlocked) {
      if (r.unlockedOn === today && !real.find((x) => x.id === r.id)?.unlockedOn) {
        next = notify(next, { kind: 'reward', title: `Reward unlocked: ${r.name}`, detail: 'You earned it. Claim it in Shop > Rewards to log it in your budget.' })
      }
    }
    next = setRewards(next, { real: unlocked })
  }

  return next
}

/** Which theme is actually showing. 'auto' = Ascension once earned, otherwise System Blue. */
export function activeTheme(s: GameState): string {
  const t = s.rewards.equipped.theme
  if (t === 'auto') return s.ascended ? 'ascension' : 'blue'
  return t
}

// Levels, stat levels and rank gates. Pure math: no React, easy to test.
import type { Rank, StatKey } from './types'
import { STAT_KEYS } from './stats'

export const MAX_LEVEL = 100

/** XP needed to go from `level` to `level + 1`. Grows slowly so early levels feel quick. */
export function xpToNext(level: number): number {
  return 50 + 10 * level
}

/** Total XP needed to *reach* a level from zero. Level 1 needs 0. */
export function totalXpForLevel(level: number): number {
  let total = 0
  for (let n = 1; n < level; n++) total += xpToNext(n)
  return total
}

export interface LevelInfo {
  level: number
  intoLevel: number // XP earned inside the current level
  needed: number // XP the current level needs in total
  progress: number // 0..1
}

export function levelFromXp(xp: number): LevelInfo {
  let level = 1
  let remaining = Math.max(0, xp)
  while (level < MAX_LEVEL && remaining >= xpToNext(level)) {
    remaining -= xpToNext(level)
    level++
  }
  if (level === MAX_LEVEL) return { level, intoLevel: 0, needed: 0, progress: 1 }
  const needed = xpToNext(level)
  return { level, intoLevel: remaining, needed, progress: remaining / needed }
}

/**
 * Stat level: reaching stat level L takes 5 × (L - 1)² stat XP.
 * L2 = 5 XP, L5 = 80, L10 = 405, L35 = 5780.
 */
export function statLevelFromXp(xp: number): { level: number; progress: number } {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 5)) + 1
  const start = 5 * (level - 1) ** 2
  const end = 5 * level ** 2
  return { level, progress: (xp - start) / (end - start) }
}

export interface RankGate {
  rank: Rank
  level: number
  minStat: number
}

/** To earn a rank you need the Player level AND every one of the 8 stats at minStat. */
export const RANK_GATES: RankGate[] = [
  { rank: 'E', level: 1, minStat: 1 },
  { rank: 'D', level: 10, minStat: 3 },
  { rank: 'C', level: 25, minStat: 8 },
  { rank: 'B', level: 45, minStat: 15 },
  { rank: 'A', level: 70, minStat: 25 },
  { rank: 'S', level: 90, minStat: 35 },
]

export const RANK_ORDER: Rank[] = RANK_GATES.map((g) => g.rank)

/** Highest rank whose gate is fully met right now. */
export function rankFromProgress(totalXp: number, statXp: Record<StatKey, number>): Rank {
  const level = levelFromXp(totalXp).level
  let best: Rank = 'E'
  for (const gate of RANK_GATES) {
    const statsOk = STAT_KEYS.every((k) => statLevelFromXp(statXp[k]).level >= gate.minStat)
    if (level >= gate.level && statsOk) best = gate.rank
    else break // gates must be cleared in order
  }
  return best
}

/** Ranks are permanent: keep whichever is higher. */
export function higherRank(a: Rank, b: Rank): Rank {
  return RANK_ORDER.indexOf(a) >= RANK_ORDER.indexOf(b) ? a : b
}

export function nextGate(rank: Rank): RankGate | null {
  const i = RANK_ORDER.indexOf(rank)
  return RANK_GATES[i + 1] ?? null
}

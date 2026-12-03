import type { StatKey } from './types'

/** Display info for each stat. Colors are CSS variables defined in theme.css. */
export interface StatInfo {
  key: StatKey
  name: string
  group: 'Body' | 'Mind' | 'Life'
  color: string
  fedBy: string
}

export const STATS: Record<StatKey, StatInfo> = {
  STR: { key: 'STR', name: 'Strength', group: 'Body', color: 'var(--stat-str)', fedBy: 'Lifting, bodyweight training, PRs' },
  END: { key: 'END', name: 'Endurance', group: 'Body', color: 'var(--stat-end)', fedBy: 'Cardio, walks, runs, steps' },
  VIT: { key: 'VIT', name: 'Vitality', group: 'Body', color: 'var(--stat-vit)', fedBy: 'Macros, water, sleep, body progress' },
  INT: { key: 'INT', name: 'Intellect', group: 'Mind', color: 'var(--stat-int)', fedBy: 'Reading, learning, skills, journaling' },
  SPR: { key: 'SPR', name: 'Spirit', group: 'Mind', color: 'var(--stat-spr)', fedBy: 'Meditation, mood check-ins, gratitude, calming quests' },
  CHA: { key: 'CHA', name: 'Charisma', group: 'Mind', color: 'var(--stat-cha)', fedBy: 'Reaching out, social quests, kindness' },
  DIS: { key: 'DIS', name: 'Discipline', group: 'Life', color: 'var(--stat-dis)', fedBy: 'Streaks, wake time, no-phone and no-junk, clearing penalties' },
  WLT: { key: 'WLT', name: 'Wealth', group: 'Life', color: 'var(--stat-wlt)', fedBy: 'Budget, savings, debt payoff, cooking at home' },
}

export const STAT_KEYS: StatKey[] = ['STR', 'END', 'VIT', 'INT', 'SPR', 'CHA', 'DIS', 'WLT']

export function emptyStatXp(): Record<StatKey, number> {
  return { STR: 0, END: 0, VIT: 0, INT: 0, SPR: 0, CHA: 0, DIS: 0, WLT: 0 }
}

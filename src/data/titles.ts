// Titles: earned by playing, worn one at a time. Most carry a small XP perk.
// Add your own: give it an id, a name, how it's earned (`check`) and an optional perk.
import type { GameState, Rank, StatKey } from '../game/types'
import { statLevelFromXp, RANK_ORDER } from '../game/progression'

export interface TitlePerk {
  /** Which XP gets the boost. 'ALL' = every stat. */
  stat: StatKey | 'ALL'
  /** Percent bonus, e.g. 10 = +10%. */
  pct: number
}

export interface TitleDef {
  id: string
  name: string
  how: string
  perk?: TitlePerk
  check: (s: GameState) => boolean
  /** Hidden titles show as "???" until earned. */
  hidden?: boolean
}

const statLv = (s: GameState, k: StatKey) => statLevelFromXp(s.statXp[k]).level
const rankAtLeast = (s: GameState, r: Rank) => RANK_ORDER.indexOf(s.rank) >= RANK_ORDER.indexOf(r)

const statTitle = (id: string, name: string, stat: StatKey): TitleDef => ({
  id,
  name,
  how: `${stat} level 5`,
  perk: { stat, pct: 10 },
  check: (s) => statLv(s, stat) >= 5,
})

export const TITLES: TitleDef[] = [
  { id: 'awakened', name: 'The Awakened', how: 'Finish Awakening', check: (s) => !!s.profile },
  statTitle('iron-grip', 'Iron Grip', 'STR'),
  statTitle('long-road', 'Long Road', 'END'),
  statTitle('vital-spark', 'Vital Spark', 'VIT'),
  statTitle('lamp-keeper', 'Lamp Keeper', 'INT'),
  statTitle('still-water', 'Still Water', 'SPR'),
  statTitle('open-door', 'Open Door', 'CHA'),
  statTitle('unbent', 'Unbent', 'DIS'),
  statTitle('iron-wallet', 'Iron Wallet', 'WLT'),
  { id: 'seven-suns', name: 'Seven Suns', how: 'A 7-day streak', perk: { stat: 'DIS', pct: 15 }, check: (s) => s.bestStreak >= 7 },
  { id: 'unbroken', name: 'Unbroken', how: 'A 30-day streak', perk: { stat: 'ALL', pct: 5 }, check: (s) => s.bestStreak >= 30 },
  { id: 'gatebreaker', name: 'Gatebreaker', how: 'Reach rank D', perk: { stat: 'ALL', pct: 3 }, check: (s) => rankAtLeast(s, 'D') },
  { id: 'high-gate', name: 'High Gate', how: 'Reach rank B', perk: { stat: 'ALL', pct: 8 }, check: (s) => rankAtLeast(s, 'B') },
  { id: 'apex', name: 'Apex', how: 'Reach rank S', perk: { stat: 'ALL', pct: 12 }, check: (s) => s.rank === 'S' },
  {
    id: 'debt-slayer',
    name: 'Debt Slayer',
    how: 'Pay a debt down to $0',
    perk: { stat: 'WLT', pct: 15 },
    check: (s) => s.money.debts.some((d) => d.startBalance > 0 && d.balance <= 0),
  },
  { id: 'iron-regular', name: 'Iron Regular', how: 'Log 25 workouts', perk: { stat: 'STR', pct: 15 }, check: (s) => s.body.workouts.length >= 25 },
  {
    id: 'home-chef',
    name: 'Home Chef',
    how: 'Cook at home on 10 days',
    perk: { stat: 'VIT', pct: 10 },
    check: (s) => s.food.claimed.filter((k) => k.startsWith('cook:')).length >= 10,
  },
  {
    id: 'clean-slate',
    name: 'Clean Slate',
    how: 'Finish 30 Days Clean',
    perk: { stat: 'VIT', pct: 15 },
    check: (s) => s.adventure.challenges.some((c) => c.defId === 'no-junk-30' && c.status === 'done'),
  },
  {
    id: 'seventy-five',
    name: 'The Seventy-Five',
    how: 'Finish the 75-Day Run',
    perk: { stat: 'DIS', pct: 20 },
    check: (s) => s.adventure.challenges.some((c) => c.defId === 'discipline-75' && c.status === 'done'),
  },
  {
    id: 'boss-hunter',
    name: 'Boss Hunter',
    how: 'Defeat 3 monthly bosses',
    perk: { stat: 'ALL', pct: 5 },
    check: (s) => Object.values(s.adventure.bosses).filter((b) => b === 'defeated').length >= 3,
  },
  {
    id: 'delver',
    name: 'Gate Delver',
    how: 'Clear 3 dungeons',
    perk: { stat: 'ALL', pct: 4 },
    check: (s) => s.adventure.dungeons.filter((d) => d.status === 'cleared').length >= 3,
  },
  // Hidden: you only find out these exist by earning them.
  {
    id: 'night-owl-reformed',
    name: 'Reformed Night Owl',
    how: 'Log 30 nights of sleep',
    perk: { stat: 'VIT', pct: 10 },
    hidden: true,
    check: (s) => s.body.claimed.filter((k) => k.startsWith('sleep:')).length >= 30,
  },
  {
    id: 'phoenix',
    name: 'Phoenix',
    how: 'Lose a streak, then build a new one of 14 days',
    perk: { stat: 'SPR', pct: 10 },
    hidden: true,
    check: (s) => s.streak >= 14 && s.rewards.claimed.includes('streak-lost'),
  },
  {
    id: 'lucky',
    name: 'Fortune’s Favorite',
    how: 'Find 10 pieces of loot',
    perk: { stat: 'ALL', pct: 4 },
    hidden: true,
    check: (s) => s.rewards.claimed.filter((k) => k.startsWith('drop:')).length >= 10,
  },
]

export const titleById = (id: string | null) => TITLES.find((t) => t.id === id) ?? null

export function perkText(p?: TitlePerk): string {
  if (!p) return 'No perk, just bragging rights'
  return `+${p.pct}% ${p.stat === 'ALL' ? 'all' : p.stat} XP`
}

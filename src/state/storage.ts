// Saving and loading. Everything lives in this browser's localStorage on the phone:
// nothing is ever sent anywhere.
import type { GameState } from '../game/types'
import { DEFAULT_SETTINGS, newGame } from './actions'
import { emptyStatXp } from '../game/stats'
import { newMoney } from '../game/money'
import { newBody } from '../game/body'
import { newFood } from '../game/food'
import { dateKey } from '../game/dates'
import { newRewards } from '../game/rewards'
import { newAdventure } from '../game/adventure'
import { newHabits } from '../game/habits'
import { newJournal } from '../game/journal'
import { newReminders } from '../game/reminders'

const KEY = 'the-system:save'

export function loadState(): GameState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return newGame()
    return migrate(JSON.parse(raw))
  } catch {
    return newGame()
  }
}

export function saveState(state: GameState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Storage full or blocked (e.g. private browsing). The app keeps working in memory.
  }
}

export function clearState(): void {
  localStorage.removeItem(KEY)
}

/**
 * Fill in anything missing from older saves or backups, so new fields never crash old data.
 * When the save format changes in a big way, bump `version` and convert here.
 */
export function migrate(data: unknown): GameState {
  if (!data || typeof data !== 'object') throw new Error('Not a save file')
  const d = data as Partial<GameState>
  if (d.version !== 1) throw new Error('Unknown save version')
  const base = newGame()
  delete (d as { photoData?: unknown }).photoData // photos from a backup are restored separately
  return {
    ...base,
    ...d,
    settings: { ...DEFAULT_SETTINGS, ...d.settings },
    statXp: { ...emptyStatXp(), ...d.statXp },
    days: d.days ?? {},
    customQuests: d.customQuests ?? [],
    pendingPenalties: d.pendingPenalties ?? [],
    lastSeenDate: d.lastSeenDate ?? null,
    ascended: d.ascended ?? false,
    gold: d.gold ?? 0,
    owned: d.owned ?? [],
    money: migrateMoney(d),
    // Saves from before the Body and food update get empty sections.
    body: { ...newBody(), ...d.body },
    food: { ...newFood(), ...d.food },
    // Saves from before the Rewards update start with an empty bag.
    rewards: migrateRewards(d),
    adventure: { ...newAdventure(), ...d.adventure },
    // Saves from before the Habits update start with an empty tracker, journal and reminder list.
    habits: { ...newHabits(), ...d.habits },
    journal: { ...newJournal(), ...d.journal },
    reminders: { ...newReminders(), ...d.reminders, builtIn: { ...newReminders().builtIn, ...d.reminders?.builtIn } },
  } as GameState
}

function migrateRewards(d: Partial<GameState>): GameState['rewards'] {
  const base = newRewards()
  if (!d.rewards) return base
  return { ...base, ...d.rewards, loot: { ...base.loot, ...d.rewards.loot }, equipped: { ...base.equipped, ...d.rewards.equipped } }
}

/** Saves from before the Money update get a fresh Money tab (with their savings goal). */
function migrateMoney(d: Partial<GameState>): GameState['money'] {
  const base = newMoney(dateKey(), d.profile?.savingsGoal ?? 0)
  if (!d.money) return base
  return { ...base, ...d.money, pay: { ...base.pay, ...d.money.pay } }
}

/** Ask the browser not to clear our data when space is low (helps on iPhone). */
export async function requestPersistentStorage(): Promise<void> {
  try {
    await navigator.storage?.persist?.()
  } catch {
    // Not supported: fine.
  }
}

/** Turn the save into a downloadable backup file. */
export function backupFile(state: GameState, photoData: Record<string, string> = {}): File {
  // Progress photos ride along as text (see photos.ts), under their own key.
  const blob = JSON.stringify({ ...state, photoData }, null, 2)
  const stamp = new Date().toISOString().slice(0, 10)
  return new File([blob], `the-system-backup-${stamp}.json`, { type: 'application/json' })
}

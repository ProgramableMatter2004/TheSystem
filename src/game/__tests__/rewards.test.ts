import { describe, expect, it } from 'vitest'
import { checkIn, completeAwakening, grantXp, newGame, questAward, toggleQuest, buyItem } from '../../state/actions'
import { activateCheatMeal, activateDoubleXp, addRealReward, buyLoot, claimRealReward, equip, setTitle } from '../../state/rewardActions'
import { awardUnlocks, clearDayLoot, rollClearLoot, xpBoost, activeTheme } from '../rewards'
import { settlePastDays } from '../daily'
import { migrate } from '../../state/storage'
import { totalXpForLevel } from '../progression'
import { addDays } from '../dates'
import type { GameState, Profile } from '../types'

const profile: Profile = {
  name: 'Tester', age: 25, heightIn: 70, weightLb: 180, goalWeightLb: 170,
  payType: 'hourly', hourlyWage: 20, salary: 0, hoursPerWeek: 40, paySchedule: 'biweekly',
  state: 'MI', savingsGoal: 1000, macros: { calories: 2400, protein: 170, carbs: 250, fat: 80 },
}
const DAY = '2026-12-01'
const started = (): GameState => completeAwakening(newGame(), profile, DAY)
const withLoot = (s: GameState, id: 'streak-shield' | 'double-xp' | 'cheat-meal', n = 1): GameState => ({
  ...s,
  rewards: { ...s.rewards, loot: { ...s.rewards.loot, [id]: n } },
})

describe('loot', () => {
  it('Double XP doubles quest XP for that day only, and un-checking takes back the same amount', () => {
    let s = checkIn(withLoot(started(), 'double-xp'), DAY, { mood: 3, tags: [], condition: 'normal' })
    const q = s.days[DAY].quests[0]
    const normal = xpBoost(s, q.stats, DAY)
    s = activateDoubleXp(s, DAY)
    expect(s.rewards.loot['double-xp']).toBe(0)
    expect(xpBoost(s, q.stats, DAY)).toBeCloseTo(normal * 2)
    const award = questAward(s, DAY, q)
    const before = s.totalXp
    s = toggleQuest(s, DAY, q.uid)
    expect(s.totalXp - before).toBe(award)
    s = toggleQuest(s, DAY, q.uid)
    expect(s.totalXp).toBe(before)
    expect(xpBoost(s, ['STR'], addDays(DAY, 1))).toBeCloseTo(xpBoost(started(), ['STR'], addDays(DAY, 1)))
  })

  it('a Streak Shield saves the streak on a missed day, but the penalty still comes', () => {
    let s = withLoot({ ...started(), streak: 5, lastSeenDate: DAY }, 'streak-shield')
    s = settlePastDays(s, addDays(DAY, 3))
    expect(s.streak).toBe(5)
    expect(s.rewards.loot['streak-shield']).toBe(0)
    expect(s.pendingPenalties.length).toBe(1)
    // No shield left: the next miss resets it.
    s = settlePastDays(s, addDays(DAY, 6))
    expect(s.streak).toBe(0)
    expect(s.rewards.claimed).toContain('streak-lost')
  })

  it('the daily clear roll is fixed per day, so re-checking cannot farm loot', () => {
    // Find a day that drops something.
    let day = DAY
    while (!rollClearLoot(day)) day = addDays(day, 1)
    let s = clearDayLoot(started(), day)
    const total = () => Object.values(s.rewards.loot).reduce((a, b) => a + b, 0)
    expect(total()).toBe(1)
    s = clearDayLoot(s, day)
    expect(total()).toBe(1)
  })

  it('pays a Streak Shield every 7 streak days', () => {
    const s = clearDayLoot({ ...started(), streak: 7 }, '2026-01-01')
    expect(s.rewards.loot['streak-shield']).toBeGreaterThanOrEqual(1)
  })

  it('a Cheat Meal Pass completes the no-junk style quests and needs a check-in', () => {
    let s = withLoot(started(), 'cheat-meal')
    expect(activateCheatMeal(s, DAY)).toBe(s)
    s = checkIn(s, DAY, { mood: 3, tags: [], condition: 'normal' })
    s = { ...s, days: { ...s.days, [DAY]: { ...s.days[DAY], quests: [{ ...s.days[DAY].quests[0], defId: 'no-junk', uid: 'x' }, ...s.days[DAY].quests.slice(1)] } } }
    s = activateCheatMeal(s, DAY)
    expect(s.rewards.cheatMealDates).toContain(DAY)
    expect(s.days[DAY].quests.find((q) => q.uid === 'x')?.done).toBe(true)
  })

  it('buying loot costs Gold', () => {
    const s = buyLoot({ ...started(), gold: 300 }, 'streak-shield')
    expect(s.gold).toBe(0)
    expect(s.rewards.loot['streak-shield']).toBe(1)
    expect(buyLoot(s, 'streak-shield')).toBe(s)
  })

  it('pays a Double XP Scroll every 5 levels, once', () => {
    let s = { ...started(), totalXp: totalXpForLevel(11) }
    s = awardUnlocks(s, DAY)
    expect(s.rewards.loot['double-xp']).toBe(2)
    expect(awardUnlocks(s, DAY).rewards.loot['double-xp']).toBe(2)
  })
})

describe('titles', () => {
  it('earns a stat title and its perk boosts only that stat', () => {
    let s = { ...started(), statXp: { ...started().statXp, WLT: 80 } }
    s = awardUnlocks(s, DAY)
    expect(s.rewards.titles).toContain('iron-wallet')
    expect(s.rewards.notices.some((n) => n.title.includes('Iron Wallet'))).toBe(true)
    const plain = s
    s = setTitle(s, 'iron-wallet')
    // (weekly events and seasons also boost, so compare against no title)
    expect(xpBoost(s, ['WLT'], DAY) / xpBoost(plain, ['WLT'], DAY)).toBeCloseTo(1.1)
    expect(xpBoost(s, ['STR'], DAY)).toBe(xpBoost(plain, ['STR'], DAY))
    const before = s.statXp.WLT
    s = grantXp(s, 100, ['WLT'], DAY)
    expect(s.statXp.WLT - before).toBe(Math.round(100 * xpBoost(s, ['WLT'], DAY)))
  })
  it("can't wear a title that isn't earned", () => {
    const s = started()
    expect(setTitle(s, 'apex')).toBe(s)
  })
})

describe('cosmetics', () => {
  it('buys a theme with Gold and wears it', () => {
    let s = { ...started(), gold: 1000 }
    expect(equip(s, 'theme', 'crimson')).toBe(s)
    s = buyItem(s, 'crimson')
    expect(s.gold).toBe(100)
    s = equip(s, 'theme', 'crimson')
    expect(activeTheme(s)).toBe('crimson')
  })
  it('earned-only themes cannot be bought, and unlock by themselves', () => {
    let s = { ...started(), gold: 99999 }
    expect(buyItem(s, 'starfall')).toBe(s)
    s = awardUnlocks({ ...s, bestStreak: 100 }, DAY)
    expect(s.owned).toContain('eclipse')
    expect(equip(s, 'theme', 'eclipse').rewards.equipped.theme).toBe('eclipse')
  })
  it("'auto' shows Ascension once earned", () => {
    expect(activeTheme({ ...started(), ascended: true })).toBe('ascension')
    expect(activeTheme(started())).toBe('blue')
  })
})

describe('real-life rewards', () => {
  it('unlocks at the milestone and claiming logs it in the budget', () => {
    let s = addRealReward(started(), { name: 'Headphones', cost: 80, kind: 'level', target: 3 })
    s = awardUnlocks(s, DAY)
    expect(s.rewards.real[0].unlockedOn).toBeNull()
    s = awardUnlocks({ ...s, totalXp: totalXpForLevel(3) }, DAY)
    expect(s.rewards.real[0].unlockedOn).toBe(DAY)
    s = claimRealReward(s, DAY, s.rewards.real[0].id)
    expect(s.rewards.real[0].claimedOn).toBe(DAY)
    const exp = s.money.expenses.find((e) => e.id === s.rewards.real[0].expenseId)
    expect(exp?.amount).toBe(80)
    expect(exp?.categoryId).toBe('fun')
    // Can't claim twice.
    expect(claimRealReward(s, DAY, s.rewards.real[0].id)).toBe(s)
  })
})

describe('old saves', () => {
  it('get an empty rewards bag', () => {
    const old = JSON.parse(JSON.stringify(started()))
    delete old.rewards
    const s = migrate(old)
    expect(s.rewards.loot['streak-shield']).toBe(0)
    expect(s.rewards.equipped.theme).toBe('auto')
  })
})

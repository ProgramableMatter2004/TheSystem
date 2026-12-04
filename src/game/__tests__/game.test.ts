import { describe, expect, it } from 'vitest'
import { levelFromXp, rankFromProgress, statLevelFromXp, totalXpForLevel } from '../progression'
import { generateQuests, settlePastDays } from '../daily'
import { buyItem, checkIn, completeAwakening, grantXp, newGame, toggleQuest } from '../../state/actions'
import type { GameState, Profile, StatKey } from '../types'
import { addDays } from '../dates'

const profile: Profile = {
  name: 'Tester', age: 25, heightIn: 70, weightLb: 180, goalWeightLb: 170,
  payType: 'hourly', hourlyWage: 20, salary: 0, hoursPerWeek: 40, paySchedule: 'biweekly',
  state: 'MI', savingsGoal: 1000, macros: { calories: 2400, protein: 170, carbs: 250, fat: 80 },
}
const DAY = '2026-12-01'
const started = (): GameState => completeAwakening(newGame(), profile, DAY)
const allStats = (xp: number) =>
  Object.fromEntries(['STR', 'END', 'VIT', 'INT', 'SPR', 'CHA', 'DIS', 'WLT'].map((k) => [k, xp])) as Record<StatKey, number>

describe('levels', () => {
  it('starts at level 1 and levels up at 60 XP', () => {
    expect(levelFromXp(0).level).toBe(1)
    expect(levelFromXp(59).level).toBe(1)
    expect(levelFromXp(60).level).toBe(2)
  })
  it('caps at 100', () => {
    expect(levelFromXp(10_000_000).level).toBe(100)
    expect(levelFromXp(totalXpForLevel(100)).level).toBe(100)
  })
  it('stat levels follow 5 × (L-1)²', () => {
    expect(statLevelFromXp(0).level).toBe(1)
    expect(statLevelFromXp(80).level).toBe(5)
    expect(statLevelFromXp(5780).level).toBe(35)
  })
})

describe('ranks', () => {
  it('needs both the level and every stat', () => {
    const xpForD = totalXpForLevel(10)
    expect(rankFromProgress(xpForD, allStats(0))).toBe('E')
    expect(rankFromProgress(xpForD, allStats(20))).toBe('D')
    const lopsided = { ...allStats(20), CHA: 0 }
    expect(rankFromProgress(xpForD, lopsided)).toBe('E')
  })
})

describe('daily quests', () => {
  it('gives equal standard and mental quests', () => {
    const quests = generateQuests(started(), DAY, { mood: 3, tags: [], condition: 'normal' })
    const std = quests.filter((q) => q.kind === 'standard').length
    const mental = quests.filter((q) => q.kind === 'mental').length
    expect(std).toBe(3)
    expect(mental).toBe(3)
  })
  it('gives no hard quests on rough days', () => {
    const quests = generateQuests(started(), DAY, { mood: 1, tags: ['Anxious'], condition: 'normal' })
    expect(quests.length).toBe(6)
  })
  it('skips injured body parts', () => {
    for (let i = 0; i < 20; i++) {
      const day = addDays(DAY, i)
      const quests = generateQuests(started(), day, { mood: 5, tags: [], condition: 'injured', injuredPart: 'legs' })
      expect(quests.some((q) => ['squats-50', 'walk-20', 'run-5k', 'cardio-30', 'steps-8k'].includes(q.defId))).toBe(false)
    }
  })
  it('swaps physical quests for recovery when sick', () => {
    const quests = generateQuests(started(), DAY, { mood: 2, tags: [], condition: 'sick' })
    expect(quests.length).toBe(4)
    expect(quests.some((q) => ['lift-session', 'pushups-30', 'cardio-30'].includes(q.defId))).toBe(false)
  })
})

describe('streaks and penalties', () => {
  it('counts a streak when every quest is cleared, and gives XP', () => {
    let s = checkIn(started(), DAY, { mood: 3, tags: [], condition: 'normal' })
    for (const q of s.days[DAY].quests) s = toggleQuest(s, DAY, q.uid)
    expect(s.streak).toBe(1)
    expect(s.totalXp).toBeGreaterThan(50)
  })
  it('un-checking takes the XP back exactly', () => {
    let s = checkIn(started(), DAY, { mood: 3, tags: [], condition: 'normal' })
    const before = s.totalXp
    const uid = s.days[DAY].quests[0].uid
    s = toggleQuest(s, DAY, uid)
    s = toggleQuest(s, DAY, uid)
    expect(s.totalXp).toBe(before)
  })
  it('missed quests reset the streak and add a penalty', () => {
    let s = { ...checkIn(started(), DAY, { mood: 3, tags: [], condition: 'normal' }), streak: 4 }
    s = settlePastDays(s, addDays(DAY, 1))
    expect(s.streak).toBe(0)
    expect(s.pendingPenalties.length).toBe(1)
    s = checkIn(s, addDays(DAY, 1), { mood: 3, tags: [], condition: 'normal' })
    expect(s.days[addDays(DAY, 1)].quests[0].kind).toBe('penalty')
  })
  it('sick days freeze the streak with no penalty', () => {
    let s = { ...checkIn(started(), DAY, { mood: 2, tags: [], condition: 'sick' }), streak: 4 }
    s = settlePastDays(s, addDays(DAY, 1))
    expect(s.streak).toBe(4)
    expect(s.pendingPenalties.length).toBe(0)
  })
  it('skipping the app for days breaks the streak', () => {
    let s = { ...started(), streak: 3 }
    s = settlePastDays(s, addDays(DAY, 3))
    expect(s.streak).toBe(0)
  })
})

describe('ascension', () => {
  it('unlocks at rank S and level 100, and stays unlocked', () => {
    let s = { ...started(), statXp: allStats(10_000) }
    expect(s.ascended).toBe(false)
    s = grantXp(s, totalXpForLevel(100), ['DIS'])
    expect(s.rank).toBe('S')
    expect(s.ascended).toBe(true)
    s = grantXp(s, -totalXpForLevel(100), ['DIS'])
    expect(s.ascended).toBe(true)
  })
})

describe('gold and the shop', () => {
  it('quests pay gold, and un-checking takes it back', () => {
    let s = checkIn(started(), DAY, { mood: 3, tags: [], condition: 'normal' })
    const uid = s.days[DAY].quests[0].uid
    s = toggleQuest(s, DAY, uid)
    expect(s.gold).toBeGreaterThan(0)
    s = toggleQuest(s, DAY, uid)
    expect(s.gold).toBe(0)
  })
  it('buys an item only with enough gold', () => {
    expect(buyItem({ ...started(), gold: 100 }, 'body-scan').owned).toEqual([])
    const s = buyItem({ ...started(), gold: 600 }, 'body-scan')
    expect(s.owned).toEqual(['body-scan'])
    expect(s.gold).toBe(100)
  })
})

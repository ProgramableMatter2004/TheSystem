import { describe, expect, it } from 'vitest'
import { checkIn, completeAwakening, newGame, toggleQuest } from '../../state/actions'
import {
  activeEncounter, adventureBoost, answerEncounter, bossDamage, bossFor, checkAdventure, encounterSchedule, enterDungeon, seasonFor, settleAdventure,
  setWeeklyGoal, startChallenge, tickChallenge, weekStart, weeklyEvent, weeklyRecap, challengeProgress,
} from '../adventure'
import { migrate } from '../../state/storage'
import { addDays } from '../dates'
import type { GameState, Profile } from '../types'

const profile: Profile = {
  name: 'Tester', age: 25, heightIn: 70, weightLb: 180, goalWeightLb: 170,
  payType: 'hourly', hourlyWage: 20, salary: 0, hoursPerWeek: 40, paySchedule: 'biweekly',
  state: 'MI', savingsGoal: 1000, macros: { calories: 2400, protein: 170, carbs: 250, fat: 80 },
}
const DAY = '2026-12-02' // a Wednesday
const started = (): GameState => ({ ...completeAwakening(newGame(new Date(2026, 0, 1)), profile, DAY) })
const clearDay = (s: GameState, d: string) => {
  let n = checkIn(s, d, { mood: 3, tags: [], condition: 'normal' })
  for (const q of n.days[d].quests) n = toggleQuest(n, d, q.uid)
  return n
}

describe('calendar', () => {
  it('weeks start on Monday', () => {
    expect(weekStart('2026-12-02')).toBe('2026-11-30')
    expect(weekStart('2026-12-06')).toBe('2026-11-30') // Sunday
    expect(weekStart('2026-12-07')).toBe('2026-12-07')
  })
  it('seasons: winter is bulk, summer is shred', () => {
    expect(seasonFor('2026-12-10').id).toBe('bulk')
    expect(seasonFor('2027-02-10').id).toBe('bulk')
    expect(seasonFor('2027-07-04').id).toBe('shred')
  })
  it('the weekly event stays the same all week and boosts its stat', () => {
    const e = weeklyEvent('2026-11-30')
    expect(weeklyEvent('2026-12-06').id).toBe(e.id)
    expect(weeklyEvent('2026-12-07').id).not.toBe(e.id)
    expect(adventureBoost([e.stat], '2026-12-02')).toBeGreaterThanOrEqual(1.25)
  })
})

describe('random encounters', () => {
  it('8 to 15 a month, on different days', () => {
    for (const m of ['2026-12', '2027-01', '2027-02', '2027-03']) {
      const list = encounterSchedule(m)
      expect(list.length).toBeGreaterThanOrEqual(8)
      expect(list.length).toBeLessThanOrEqual(15)
      expect(new Set(list.map((e) => e.date)).size).toBe(list.length)
    }
  })
  it('appears at its hour, pays once, and can be skipped', () => {
    const e = encounterSchedule('2026-12')[0]
    const s = started()
    expect(activeEncounter(s, e.date, e.hour - 1)).toBeNull()
    expect(activeEncounter(s, e.date, e.hour)?.def.id).toBe(e.def.id)
    const done = answerEncounter(s, e.date, e.hour, true)
    expect(done.totalXp).toBeGreaterThan(s.totalXp)
    expect(activeEncounter(done, e.date, 23)).toBeNull()
    const skipped = answerEncounter(s, e.date, e.hour, false)
    expect(skipped.totalXp).toBe(s.totalXp)
    expect(skipped.adventure.encounters[0].status).toBe('skipped')
  })
})

describe('boss', () => {
  it('takes damage from XP this month, double from its weak stat, and pays when defeated', () => {
    let s = checkAdventure(started(), DAY) // takes the month snapshot
    const boss = bossFor('2026-12')
    s = { ...s, statXp: { ...s.statXp, [boss.weak]: s.statXp[boss.weak] + 100 } }
    expect(bossDamage(s, '2026-12')).toBe(200)
    s = { ...s, statXp: { ...s.statXp, [boss.weak]: s.statXp[boss.weak] + boss.hp } }
    s = checkAdventure(s, DAY)
    expect(s.adventure.bosses['2026-12']).toBe('defeated')
    expect(s.rewards.loot['double-xp']).toBeGreaterThanOrEqual(1)
  })
  it('escapes when the month ends', () => {
    const s = settleAdventure(checkAdventure(started(), DAY), '2027-01-01')
    expect(s.adventure.bosses['2026-12']).toBe('escaped')
  })
})

describe('dungeons', () => {
  it('clears when every day is met, collapses on a missed day', () => {
    let s = enterDungeon(started(), DAY, 'clockwork-spire')
    for (let i = 0; i < 5; i++) s = checkAdventure(clearDay(s, addDays(DAY, i)), addDays(DAY, i))
    expect(s.adventure.dungeons[0].status).toBe('cleared')

    let f = enterDungeon(started(), DAY, 'clockwork-spire')
    f = clearDay(f, DAY)
    f = settleAdventure(f, addDays(DAY, 2)) // day 2 missed
    expect(f.adventure.dungeons[0].status).toBe('failed')
  })
  it('only one at a time', () => {
    const s = enterDungeon(started(), DAY, 'iron-crypt')
    expect(enterDungeon(s, DAY, 'ember-trail')).toBe(s)
  })
})

describe('challenges', () => {
  it('no-junk counts ticked days and fails after a missed day', () => {
    let s = startChallenge(started(), DAY, 'no-junk-30')
    const id = s.adventure.challenges[0].id
    s = tickChallenge(s, DAY, id)
    s = tickChallenge(s, DAY, id) // twice the same day = once
    expect(challengeProgress(s, s.adventure.challenges[0], DAY)).toBe(1)
    s = settleAdventure(s, addDays(DAY, 2))
    expect(s.adventure.challenges[0].status).toBe('failed')
  })
  it('a book a month pays INT for each book', () => {
    let s = startChallenge(started(), DAY, 'book-month')
    const id = s.adventure.challenges[0].id
    const int = s.statXp.INT
    s = tickChallenge(s, DAY, id)
    expect(s.statXp.INT).toBeGreaterThan(int)
    // A month with no book ends it.
    s = settleAdventure(s, '2027-02-01')
    expect(s.adventure.challenges[0].status).toBe('failed')
  })
})

describe('weekly goal and recap', () => {
  it('wins the goal when reached and pays once', () => {
    let s = setWeeklyGoal(started(), DAY, 'checkins', 1)
    s = checkAdventure(checkIn(s, DAY, { mood: 4, tags: ['Calm'], condition: 'normal' }), DAY)
    expect(s.adventure.goals['2026-11-30'].result).toBe('won')
    const gold = s.gold
    expect(checkAdventure(s, DAY).gold).toBe(gold)
  })
  it('marks a goal missed after the week', () => {
    let s = setWeeklyGoal(started(), DAY, 'clears', 5)
    s = settleAdventure(s, '2026-12-08')
    expect(s.adventure.goals['2026-11-30'].result).toBe('missed')
  })
  it('recaps mood patterns', () => {
    let s = checkIn(started(), DAY, { mood: 2, tags: ['Anxious'], condition: 'normal' })
    s = checkIn(s, addDays(DAY, 1), { mood: 4, tags: ['Anxious', 'Calm'], condition: 'normal' })
    const r = weeklyRecap(s, '2026-11-30')
    expect(r.checkins).toBe(2)
    expect(r.avgMood).toBe(3)
    expect(r.topTags[0]).toBe('Anxious')
  })
})

describe('achievements', () => {
  it('earned once with Gold', () => {
    let s = checkAdventure(clearDay(started(), DAY), DAY)
    expect(s.adventure.achievements['first-clear']).toBe(DAY)
    const gold = s.gold
    s = checkAdventure(s, DAY)
    expect(s.gold).toBe(gold)
  })
})

describe('old saves', () => {
  it('get an empty adventure log', () => {
    const old = JSON.parse(JSON.stringify(started()))
    delete old.adventure
    expect(migrate(old).adventure.dungeons).toEqual([])
  })
})

import { describe, expect, it } from 'vitest'
import { ALL_DAILY_QUESTS, MENTAL_QUESTS, PENALTY_QUESTS, RECOVERY_QUESTS, STANDARD_QUESTS } from '../../data/questPool'
import { generateQuests } from '../daily'
import { checkIn, completeAwakening, newGame, toggleHiddenQuest, toggleQuest } from '../../state/actions'
import { addHabit, HABIT_DAILY_CAP, HABIT_XP, toggleHabit } from '../../state/habitActions'
import { habitStreak, weekGrid } from '../habits'
import { addEntry, JOURNAL_XP } from '../../state/journalActions'
import { promptFor } from '../journal'
import { dueAlerts, icsFor } from '../reminders'
import { addReminder, dismissAlert, markBackup } from '../../state/reminderActions'
import { itemsFromSlot, logFood, logMeal, saveMeal } from '../../state/foodActions'
import { dayEntries } from '../food'
import { addDays } from '../dates'
import type { GameState, Profile, StatKey } from '../types'
import { migrate } from '../../state/storage'

const profile: Profile = {
  name: 'Tester', age: 25, heightIn: 70, weightLb: 180, goalWeightLb: 170,
  payType: 'hourly', hourlyWage: 20, salary: 0, hoursPerWeek: 40, paySchedule: 'biweekly',
  state: 'MI', savingsGoal: 1000, macros: { calories: 2400, protein: 170, carbs: 250, fat: 80 },
}
const DAY = '2026-12-01' // a Tuesday
const started = (): GameState => completeAwakening(newGame(new Date(2026, 11, 1, 8)), profile, DAY)
const normal = { mood: 3 as const, tags: [], condition: 'normal' as const }
const STATS: StatKey[] = ['STR', 'END', 'VIT', 'INT', 'SPR', 'CHA', 'DIS', 'WLT']

describe('quest pool', () => {
  const all = [...STANDARD_QUESTS, ...MENTAL_QUESTS, ...RECOVERY_QUESTS, ...PENALTY_QUESTS]
  it('is big: 150+ quests that can be drawn', () => {
    expect(ALL_DAILY_QUESTS.length).toBeGreaterThanOrEqual(150)
  })
  it('has no duplicate ids', () => {
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length)
  })
  it('covers all eight stats on both sides, and every mental category', () => {
    for (const k of STATS) {
      expect(STANDARD_QUESTS.some((q) => q.stats.includes(k)), `standard ${k}`).toBe(true)
      expect(MENTAL_QUESTS.some((q) => q.stats.includes(k)), `mental ${k}`).toBe(true)
    }
    for (const c of ['Mind', 'Discipline', 'Wellness', 'Social', 'Growth']) {
      expect(MENTAL_QUESTS.filter((q) => q.category === c).length, c).toBeGreaterThanOrEqual(10)
    }
  })
  it('feeds 1 or 2 stats per quest', () => {
    for (const q of all) expect(q.stats.length === 1 || q.stats.length === 2, q.id).toBe(true)
  })
  it('has plenty of gentle quests for rough and sick days', () => {
    expect(MENTAL_QUESTS.filter((q) => q.gentle).length).toBeGreaterThanOrEqual(30)
    expect(RECOVERY_QUESTS.length).toBeGreaterThanOrEqual(12)
  })
})

describe('daily rotation', () => {
  it('rarely repeats yesterday, but repeats can still happen over time', () => {
    let s = started()
    let overlap = 0
    const seen = new Set<string>()
    let day = DAY
    for (let i = 0; i < 30; i++) {
      s = checkIn(s, day, normal)
      const today = s.days[day].quests.map((q) => q.defId)
      const yesterday = new Set(s.days[addDays(day, -1)]?.quests.map((q) => q.defId) ?? [])
      overlap += today.filter((id) => yesterday.has(id)).length
      today.forEach((id) => seen.add(id))
      day = addDays(day, 1)
    }
    expect(overlap / 29).toBeLessThan(0.6) // well under one repeat from yesterday per day
    expect(seen.size).toBeGreaterThan(90) // a month shows a wide spread of the pool
  })
  it('never hands out a quest switched off in the pool browser', () => {
    let s = started()
    const first = generateQuests(s, DAY, normal)
    for (const q of first) s = toggleHiddenQuest(s, q.defId)
    const again = generateQuests(s, DAY, normal)
    expect(again.some((q) => first.some((f) => f.defId === q.defId))).toBe(false)
  })
  it('keeps equal standard and mental counts', () => {
    const s = started()
    for (let i = 0; i < 10; i++) {
      const qs = generateQuests(s, addDays(DAY, i), { mood: 5, tags: [], condition: 'normal' })
      expect(qs.filter((q) => q.kind === 'standard').length).toBe(qs.filter((q) => q.kind === 'mental').length)
    }
  })
  it('only gives recovery-safe quests on sick days', () => {
    const qs = generateQuests(started(), DAY, { mood: 2, tags: [], condition: 'sick' })
    const defs = new Map([...ALL_DAILY_QUESTS].map((q) => [q.id, q]))
    for (const q of qs) expect(defs.get(q.defId)?.physical, q.defId).toBeFalsy()
  })
})

describe('habits', () => {
  it('pays XP once per habit per day', () => {
    let s = addHabit(started(), DAY, { name: 'Floss', kind: 'build', stat: 'VIT', days: [0, 1, 2, 3, 4, 5, 6] })
    const id = s.habits.list[0].id
    const xp0 = s.totalXp
    s = toggleHabit(s, DAY, id)
    const paid = s.totalXp - xp0 // HABIT_XP, plus any weekly event or season boost
    expect(paid).toBeGreaterThanOrEqual(HABIT_XP)
    s = toggleHabit(toggleHabit(s, DAY, id), DAY, id) // untick + retick
    expect(s.totalXp - xp0).toBe(paid)
  })
  it('caps habit XP per day', () => {
    let s = started()
    for (let i = 0; i < 12; i++) s = addHabit(s, DAY, { name: `H${i}`, kind: 'build', stat: 'DIS', days: [0, 1, 2, 3, 4, 5, 6] })
    for (const h of s.habits.list) s = toggleHabit(s, DAY, h.id)
    expect(s.habits.claimed.filter((k) => k.startsWith(`habit:${DAY}:`)).length).toBe(HABIT_DAILY_CAP / HABIT_XP)
  })
  it('streaks skip days the habit is not scheduled', () => {
    // Weekdays only. Dec 1 2026 is a Tuesday; Dec 5-6 are the weekend.
    let s = addHabit(started(), DAY, { name: 'Gym', kind: 'build', stat: 'STR', days: [1, 2, 3, 4, 5] })
    const id = s.habits.list[0].id
    for (const d of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07']) s = toggleHabit(s, '2026-12-07', id, d)
    const h = s.habits.list[0]
    expect(habitStreak(s.habits, h, '2026-12-07')).toBe(5)
    expect(habitStreak(s.habits, h, '2026-12-08')).toBe(5) // today still open: not broken
    expect(weekGrid(s.habits, h, '2026-12-07').map((c) => c.cell)).toEqual(['done', 'done', 'done', 'done', 'off', 'off', 'done'])
  })
  it('pays a bonus at a 7-day streak, once', () => {
    let s = addHabit(started(), DAY, { name: 'Read', kind: 'build', stat: 'INT', days: [0, 1, 2, 3, 4, 5, 6] })
    const id = s.habits.list[0].id
    for (let i = 0; i < 7; i++) s = toggleHabit(s, addDays(DAY, i), id)
    expect(s.habits.claimed).toContain(`habitstreak:${id}:7`)
    expect(s.rewards.notices.some((n) => n.title === '7-day habit streak')).toBe(true)
  })
})

describe('journal', () => {
  const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ')
  it('pays once a day for a real entry', () => {
    let s = started()
    const xp0 = s.totalXp
    s = addEntry(s, DAY, { text: 'too short', mood: 3 })
    expect(s.totalXp).toBe(xp0)
    s = addEntry(s, DAY, { text: words(20), mood: 3 })
    s = addEntry(s, DAY, { text: words(20), mood: 3 })
    expect(s.totalXp - xp0).toBe(JOURNAL_XP)
    expect(s.journal.entries).toHaveLength(3)
  })
  it('a long entry completes a Journal quest on today\'s list', () => {
    let s = checkIn(started(), DAY, normal)
    s = { ...s, days: { ...s.days, [DAY]: { ...s.days[DAY], quests: [...s.days[DAY].quests, { uid: 'j', defId: 'journal-10', title: 'Journal', kind: 'mental', category: 'Growth', stats: ['INT'], xp: 20, done: false, awarded: 0 }] } } }
    s = addEntry(s, DAY, { text: words(120), mood: 3 })
    expect(s.days[DAY].quests.find((q) => q.uid === 'j')?.done).toBe(true)
  })
  it('gives gentle prompts on rough days', () => {
    expect(promptFor(DAY, 1)).not.toBe('')
    expect(promptFor(DAY, 4)).toBe(promptFor(DAY, 4))
  })
})

describe('reminders', () => {
  const at = (date: string, h: number, m = 0) => {
    const [y, mo, d] = date.split('-').map(Number)
    return new Date(y, mo - 1, d, h, m)
  }
  it('shows a custom reminder once its time passes on a scheduled day', () => {
    const s = addReminder(started(), { title: 'Vitamins', time: '08:30', days: [2] })
    expect(dueAlerts(s, at(DAY, 8, 0)).some((a) => a.title === 'Vitamins')).toBe(false)
    expect(dueAlerts(s, at(DAY, 9, 0)).some((a) => a.title === 'Vitamins')).toBe(true)
    expect(dueAlerts(s, at('2026-12-02', 9, 0)).some((a) => a.title === 'Vitamins')).toBe(false) // Wednesday
  })
  it('dismissing hides it until the next day', () => {
    let s = addReminder(started(), { title: 'Vitamins', time: '08:30', days: [0, 1, 2, 3, 4, 5, 6] })
    s = dismissAlert(s, DAY, s.reminders.list[0].id)
    expect(dueAlerts(s, at(DAY, 9)).length).toBe(0)
    expect(dueAlerts(s, at('2026-12-02', 9)).some((a) => a.title === 'Vitamins')).toBe(true)
  })
  it('nudges a backup after a week, and stops after one is saved', () => {
    let s = started()
    expect(dueAlerts(s, at('2026-12-03', 9)).some((a) => a.id === 'b:backup')).toBe(false)
    expect(dueAlerts(s, at('2026-12-08', 9)).some((a) => a.id === 'b:backup')).toBe(true)
    s = markBackup(s, '2026-12-08')
    expect(dueAlerts(s, at('2026-12-09', 9)).some((a) => a.id === 'b:backup')).toBe(false)
  })
  it('warns about quests left in the evening', () => {
    const s = checkIn(started(), DAY, normal)
    expect(dueAlerts(s, at(DAY, 12)).some((a) => a.id === 'b:quests')).toBe(false)
    expect(dueAlerts(s, at(DAY, 20)).some((a) => a.id === 'b:quests')).toBe(true)
  })
  it('makes a repeating calendar event with an alarm', () => {
    const s = addReminder(started(), { title: 'Gym, then stretch', time: '17:45', days: [1, 3, 5] })
    const ics = icsFor(s.reminders.list[0], DAY)
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR')
    expect(ics).toContain('DTSTART:20261202T174500') // next Mon/Wed/Fri after Tue Dec 1
    expect(ics).toContain('SUMMARY:Gym\\, then stretch')
    expect(ics).toContain('BEGIN:VALARM')
  })
})

describe('saved meals', () => {
  it('saves a meal slot and logs it again with one tap', () => {
    let s = started()
    s = logFood(s, DAY, { date: DAY, meal: 'breakfast', name: 'Eggs', servings: 3, calories: 210, protein: 18, carbs: 1, fat: 15, cost: 0.9, source: 'home' })
    s = logFood(s, DAY, { date: DAY, meal: 'breakfast', name: 'Toast', servings: 2, calories: 160, protein: 6, carbs: 30, fat: 2, cost: 0.4, source: 'home' })
    s = saveMeal(s, 'Usual breakfast', itemsFromSlot(s.food, DAY, 'breakfast'))
    expect(s.food.meals[0].items).toHaveLength(2)
    const next = addDays(DAY, 1)
    s = logMeal(s, next, s.food.meals[0].id, 'lunch')
    const eaten = dayEntries(s.food, next)
    expect(eaten.map((e) => e.name)).toEqual(['Eggs', 'Toast'])
    expect(eaten.every((e) => e.meal === 'lunch')).toBe(true)
    expect(eaten.reduce((t, e) => t + e.calories, 0)).toBe(370)
  })
})

describe('old saves', () => {
  it('get the new sections filled in', () => {
    const old = JSON.parse(JSON.stringify(started())) as Record<string, unknown>
    delete old.habits
    delete old.journal
    delete old.reminders
    delete (old.food as Record<string, unknown>).meals
    delete (old.settings as Record<string, unknown>).hiddenQuests
    const s = migrate(old)
    expect(s.habits.list).toEqual([])
    expect(s.journal.entries).toEqual([])
    expect(s.reminders.backupEvery).toBe(7)
    expect(s.food.meals).toEqual([])
    expect(s.settings.hiddenQuests).toEqual([])
    // and they keep working
    expect(toggleQuest(checkIn(s, DAY, normal), DAY, 'x')).toBeTruthy()
  })
})

import { describe, expect, it } from 'vitest'
import { costPerWorkout, goalProgress, newRecords, oneRepMax, personalRecords, sleepDebt, sleepHours, sleepNeed, sleepRange, sleepScore, newEntry } from '../body'
import { canMake, caloriesOnTarget, expiringSoon, missingFor, recipeInfo, newFood } from '../food'
import { completeAwakening, newGame, checkIn } from '../../state/actions'
import { cleanWorkout, finishWorkout, logBody, logSleep, startWorkout, updateActive, BODY_XP, wakeUp, startSleep } from '../../state/bodyActions'
import { buyIngredient, cookRecipe, eatLeftover, FOOD_XP, foodXpOn, logFood, saveIngredient, saveRecipe, settleFoodDay } from '../../state/foodActions'
import { migrate } from '../../state/storage'
import { xpBoost } from '../rewards'
import { dateKey } from '../dates'
import { BUILT_IN_ROUTINES } from '../body'
import type { GameState, Profile, Workout } from '../types'

const profile: Profile = {
  name: 'Tester', age: 25, heightIn: 70, weightLb: 200, goalWeightLb: 180,
  payType: 'hourly', hourlyWage: 20, salary: 0, hoursPerWeek: 40, paySchedule: 'biweekly',
  state: 'MI', savingsGoal: 0, macros: { calories: 2000, protein: 150, carbs: 200, fat: 60 },
}
const DAY = '2026-12-04'
const started = () => completeAwakening(newGame(), profile, DAY)

const bench = (weight: number, reps: number, date = DAY): Workout => ({
  id: `w-${date}-${weight}`, date, name: 'Push', minutes: 0, cost: 0,
  entries: [{ ...newEntry('Bench press'), sets: [{ weight, reps }] }],
})

describe('training math', () => {
  it('estimates one-rep max', () => {
    expect(oneRepMax(200, 1)).toBe(200)
    expect(oneRepMax(200, 5)).toBe(233)
    expect(oneRepMax(0, 10)).toBe(0)
  })

  it('finds records and new records', () => {
    const old = [bench(185, 5, '2026-11-01')]
    expect(personalRecords(old)['bench press'].weight).toBe(185)
    expect(newRecords(bench(195, 5), old)).toEqual(['bench press'])
    expect(newRecords(bench(175, 5), old)).toEqual([])
    expect(newRecords(bench(100, 5), [])).toEqual([]) // first time is a baseline, not a record
  })

  it('spreads gym membership over the month', () => {
    const body = { ...started().body, gymMonthly: 30, workouts: [bench(100, 5, '2026-12-01'), bench(100, 5, '2026-12-02'), bench(100, 5, '2026-11-30')] }
    expect(costPerWorkout(body, '2026-12')).toEqual({ count: 2, total: 30, perWorkout: 15 })
  })

  it('pays STR once a day and completes the lifting quest', () => {
    let s = checkIn(started(), DAY, { mood: 3, tags: [], condition: 'normal' })
    s = startWorkout(s, DAY, BUILT_IN_ROUTINES[0])
    const w = s.body.active!
    s = updateActive(s, { ...w, entries: [{ ...w.entries[0], sets: [{ weight: 135, reps: 8 }, { weight: 0, reps: 0 }] }] })
    const before = s.statXp.STR
    s = finishWorkout(s, DAY)
    expect(s.body.workouts).toHaveLength(1)
    expect(s.body.workouts[0].entries[0].sets).toHaveLength(1) // empty set dropped
    expect(s.statXp.STR - before).toBeGreaterThanOrEqual(BODY_XP.lift)
    const after = s.statXp.STR
    s = finishWorkout(updateActive(startWorkout(s, DAY), { ...bench(95, 5) }), DAY)
    expect(s.statXp.STR).toBe(after) // second session today: no more lift XP
  })

  it('keeps only ticked sets once any set is ticked', () => {
    const w = bench(100, 5)
    w.entries[0].sets = [{ weight: 100, reps: 5, done: true }, { weight: 100, reps: 5, done: false }]
    expect(cleanWorkout(w).entries[0].sets).toEqual([{ weight: 100, reps: 5 }])
  })

  it('fills weights from the last time', () => {
    let s = started()
    s = { ...s, body: { ...s.body, workouts: [bench(155, 8, '2026-12-01')] } }
    s = startWorkout(s, DAY, BUILT_IN_ROUTINES[0])
    expect(s.body.active!.entries[0].sets[0].weight).toBe(155)
  })
})

describe('body stats', () => {
  it('tracks goal progress both ways', () => {
    expect(goalProgress(200, 190, 180)).toBe(0.5)
    expect(goalProgress(150, 160, 170)).toBe(0.5)
    expect(goalProgress(200, 205, 180)).toBe(0)
  })

  it('updates profile weight and pays milestones once', () => {
    let s = logBody(started(), DAY, { date: DAY, weight: 195, bodyFat: 0, measures: {} })
    expect(s.profile!.weightLb).toBe(195)
    expect(s.body.startWeight).toBe(200)
    const vit = s.statXp.VIT
    s = logBody(s, DAY, { date: DAY, weight: 190, bodyFat: 0, measures: {} }) // 50% of the way
    // (the weekly event or season can boost VIT, so allow for that)
    expect(s.statXp.VIT - vit).toBe(Math.round(BODY_XP.goalStep * xpBoost(s, ['VIT'], dateKey()))) // 50% (25% was paid at 195)
    const again = logBody(s, DAY, { date: DAY, weight: 190, bodyFat: 18, measures: {} })
    expect(again.statXp.VIT).toBe(s.statXp.VIT)
    expect(again.body.logs[0]).toMatchObject({ weight: 190, bodyFat: 18 })
  })
})

describe('sleep', () => {
  it('handles midnight', () => {
    expect(sleepHours('23:00', '07:00')).toBe(8)
    expect(sleepHours('01:30', '06:00')).toBe(4.5)
  })

  it('uses age ranges and adjusts for training and bulking', () => {
    expect(sleepRange(25)).toEqual({ low: 7, high: 9 })
    expect(sleepRange(15)).toEqual({ low: 8, high: 10 })
    expect(sleepNeed(25, { hardTraining: false, bulking: false })).toBe(8)
    expect(sleepNeed(25, { hardTraining: true, bulking: false })).toBe(8.5)
    expect(sleepNeed(25, { hardTraining: true, bulking: true })).toBe(9)
    expect(sleepNeed(70, { hardTraining: true, bulking: true })).toBe(8) // capped at the top of the range
  })

  it('scores length and bedtime', () => {
    expect(sleepScore({ bed: '22:30', hours: 8 }, 8, 9, '22:30')).toBe(100)
    expect(sleepScore({ bed: '00:30', hours: 6 }, 8, 9, '22:30')).toBe(53)
    expect(sleepScore({ bed: '23:50', hours: 8 }, 8, 9, '00:10')).toBe(100) // 20 min apart across midnight
  })

  it('adds up weekly sleep debt', () => {
    const nights = [{ date: '2026-12-03', bed: '', wake: '', hours: 6 }, { date: '2026-12-04', bed: '', wake: '', hours: 9 }, { date: '2026-11-20', bed: '', wake: '', hours: 2 }]
    expect(sleepDebt(nights, DAY, () => 8)).toBe(2)
  })

  it('one-tap bed and wake logs the night', () => {
    let s = startSleep(started(), new Date(2026, 11, 3, 23, 0))
    s = wakeUp(s, DAY, new Date(2026, 11, 4, 6, 30))
    expect(s.body.sleep[0]).toMatchObject({ date: DAY, bed: '23:00', wake: '06:30', hours: 7.5 })
    expect(s.body.sleepStarted).toBeNull()
    expect(s.statXp.VIT).toBeGreaterThan(BODY_XP.sleepBase)
  })

  it('adds an earlier-bedtime quest after a short night', () => {
    let s = logSleep(started(), DAY, { date: DAY, bed: '02:00', wake: '06:00' })
    s = checkIn(s, DAY, { mood: 3, tags: [], condition: 'normal' })
    expect(s.days[DAY].quests.some((q) => q.defId === 'sleep-early')).toBe(true)
    const std = s.days[DAY].quests.filter((q) => q.kind === 'standard').length
    expect(s.days[DAY].quests.filter((q) => q.kind === 'mental').length).toBe(std)
  })
})

function kitchen(): GameState {
  let s = started()
  s = saveIngredient(s, { id: 'egg', name: 'Eggs', unit: 'each', price: 0.3, stock: 6, expires: '', calories: 70, protein: 6, carbs: 0, fat: 5 })
  s = saveIngredient(s, { id: 'rice', name: 'Rice', unit: 'cup cooked', price: 0.25, stock: 1, expires: '2026-12-05', calories: 200, protein: 4, carbs: 45, fat: 0 })
  s = saveRecipe(s, { id: 'fr', name: 'Egg fried rice', servings: 2, steps: '', items: [{ ingredientId: 'egg', qty: 4 }, { ingredientId: 'rice', qty: 2 }] })
  return s
}

describe('food', () => {
  it('works out recipe cost and macros per serving', () => {
    const s = kitchen()
    const info = recipeInfo(s.food, s.food.recipes[0])
    expect(info.cost).toBeCloseTo(1.7)
    expect(info.perServing.cost).toBeCloseTo(0.85)
    expect(info.perServing.macros.protein).toBe(16)
  })

  it('only lists exact matches in "what can I make"', () => {
    let s = kitchen()
    expect(canMake(s.food)).toHaveLength(0)
    expect(missingFor(s.food, s.food.recipes[0])).toEqual([{ name: 'Rice', need: 2, have: 1, unit: 'cup cooked' }])
    s = buyIngredient(s, DAY, 'rice', { qty: 4, total: 2, expires: '', toBudget: true })
    expect(canMake(s.food)).toHaveLength(1)
    expect(s.food.ingredients.find((i) => i.id === 'rice')!.price).toBe(0.5) // new price reused by recipes
    expect(s.money.expenses.at(-1)).toMatchObject({ amount: 2, categoryId: 'groceries' })
  })

  it('cooks: uses the pantry, logs a serving, keeps leftovers, pays WLT', () => {
    let s = buyIngredient(kitchen(), DAY, 'rice', { qty: 1, total: 0, expires: '', toBudget: false })
    const wlt = s.statXp.WLT
    s = cookRecipe(s, DAY, 'fr', { eatNow: 1, meal: 'dinner' })
    expect(s.food.ingredients.find((i) => i.id === 'egg')!.stock).toBe(2)
    expect(s.food.entries).toHaveLength(1)
    expect(s.food.leftovers[0]).toMatchObject({ servings: 1, expires: '2026-12-08' })
    expect(s.statXp.WLT).toBeGreaterThan(wlt)
    s = eatLeftover(s, DAY, s.food.leftovers[0].id, 'lunch')
    expect(s.food.leftovers).toHaveLength(0)
    expect(s.food.entries).toHaveLength(2)
  })

  it('caps food XP at the daily allotment', () => {
    let s = started()
    const meal = { date: DAY, name: 'Chicken', servings: 1, calories: 700, protein: 60, carbs: 50, fat: 20, cost: 0, source: 'home' as const }
    for (const m of ['breakfast', 'lunch', 'dinner', 'snack', 'snack', 'dinner'] as const) s = logFood(s, DAY, { ...meal, meal: m })
    expect(foodXpOn(s.food, DAY)).toBe(FOOD_XP.meal * 4 + FOOD_XP.protein)
    s = settleFoodDay(s, '2026-12-05') // 4200 kcal vs 2000: not on target
    expect(foodXpOn(s.food, DAY)).toBe(FOOD_XP.meal * 4 + FOOD_XP.protein)
  })

  it('checks yesterday\'s calories once', () => {
    let s = logFood(started(), DAY, { date: DAY, meal: 'dinner', name: 'Day of food', servings: 1, calories: 2050, protein: 100, carbs: 0, fat: 0, cost: 0, source: 'home' })
    s = settleFoodDay(s, '2026-12-05')
    expect(foodXpOn(s.food, DAY)).toBe(FOOD_XP.meal + FOOD_XP.calories)
    expect(settleFoodDay(s, '2026-12-05')).toBe(s)
    expect(caloriesOnTarget(1700, 2000)).toBe(false)
  })

  it('flags food about to expire', () => {
    const s = kitchen()
    expect(expiringSoon(s.food, DAY).map((x) => x.name)).toEqual(['Rice'])
  })
})

describe('old saves', () => {
  it('get empty body and food sections', () => {
    const old = { ...started() } as Partial<GameState>
    delete old.body
    delete old.food
    const s = migrate(old)
    expect(s.body.workouts).toEqual([])
    expect(s.food).toEqual(newFood())
  })
})

// Suggested daily calories and macros from body stats and goal.
// Uses the Mifflin-St Jeor equation, a common estimate. It's a starting point,
// so the Player can always type their own numbers.
import type { WeightGoal } from './types'

export type Activity = 'light' | 'moderate' | 'active'
const ACTIVITY_FACTOR: Record<Activity, number> = { light: 1.375, moderate: 1.55, active: 1.725 }

export interface MacroInput {
  sex: 'male' | 'female'
  age: number
  heightIn: number
  weightLb: number
  goalWeightLb: number
  activity: Activity
}

export function goalFromWeights(weightLb: number, goalWeightLb: number): WeightGoal {
  if (goalWeightLb < weightLb - 2) return 'lose'
  if (goalWeightLb > weightLb + 2) return 'gain'
  return 'maintain'
}

export function suggestMacros(input: MacroInput) {
  const kg = input.weightLb * 0.4536
  const cm = input.heightIn * 2.54
  const bmr = 10 * kg + 6.25 * cm - 5 * input.age + (input.sex === 'male' ? 5 : -161)
  const maintenance = bmr * ACTIVITY_FACTOR[input.activity]
  const goal = goalFromWeights(input.weightLb, input.goalWeightLb)
  const calories = Math.round((maintenance + (goal === 'lose' ? -500 : goal === 'gain' ? 300 : 0)) / 10) * 10
  const protein = Math.round(0.8 * Math.max(input.goalWeightLb, input.weightLb * 0.8))
  const fat = Math.round((calories * 0.25) / 9)
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4))
  return { calories, protein, carbs, fat, goal }
}

export function grossPerPaycheck(p: { payType: 'hourly' | 'salary'; hourlyWage: number; salary: number; hoursPerWeek: number; paySchedule: string }): number {
  const yearly = p.payType === 'hourly' ? p.hourlyWage * p.hoursPerWeek * 52 : p.salary
  const periods = { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 }[p.paySchedule] ?? 26
  return yearly / periods
}

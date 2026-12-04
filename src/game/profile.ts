// Profile helpers: an empty profile and the checks for required answers.
import type { Profile } from './types'

export type Section = 'body' | 'money' | 'fuel'

export function blankProfile(): Profile {
  return {
    name: '',
    age: 0,
    heightIn: 0,
    weightLb: 0,
    goalWeightLb: 0,
    payType: 'hourly',
    hourlyWage: 0,
    salary: 0,
    hoursPerWeek: 40,
    paySchedule: 'biweekly',
    state: 'MI',
    savingsGoal: 0,
    macros: { calories: 0, protein: 0, carbs: 0, fat: 0 },
  }
}

/** Which required answers are still missing for a section. */
export function missing(p: Profile, section: Section): string[] {
  const out: string[] = []
  if (section === 'body') {
    if (!p.name.trim()) out.push('name')
    if (p.age < 10 || p.age > 110) out.push('age')
    if (p.heightIn < 36) out.push('height')
    if (p.weightLb < 50) out.push('weight')
    if (p.goalWeightLb < 50) out.push('goal weight')
  }
  if (section === 'money') {
    if (p.payType === 'hourly' && p.hourlyWage <= 0) out.push('hourly wage')
    if (p.payType === 'salary' && p.salary <= 0) out.push('salary')
  }
  if (section === 'fuel') {
    if (p.macros.calories <= 0) out.push('calories')
  }
  return out
}

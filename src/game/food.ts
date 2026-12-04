// Meals, macros, recipes, pantry and leftovers. Pure functions only (no React).
import type { FoodEntry, FoodState, Ingredient, Leftover, Macros, MealSlot, Recipe } from './types'
import { addDays, daysBetween } from './dates'

export const MEALS: Array<[MealSlot, string]> = [
  ['breakfast', 'Breakfast'],
  ['lunch', 'Lunch'],
  ['dinner', 'Dinner'],
  ['snack', 'Snack'],
]

/** A best guess at which meal it is from the clock. */
export function mealForHour(hour: number): MealSlot {
  if (hour < 10) return 'breakfast'
  if (hour < 15) return 'lunch'
  if (hour < 21) return 'dinner'
  return 'snack'
}

export function newFood(): FoodState {
  return { entries: [], saved: [], meals: [], ingredients: [], recipes: [], leftovers: [], leftoverDays: 4, claimed: [] }
}

export const ZERO: Macros = { calories: 0, protein: 0, carbs: 0, fat: 0 }

export function addMacros(a: Macros, b: Macros, times = 1): Macros {
  return {
    calories: a.calories + b.calories * times,
    protein: a.protein + b.protein * times,
    carbs: a.carbs + b.carbs * times,
    fat: a.fat + b.fat * times,
  }
}

export function scaleMacros(m: Macros, times: number): Macros {
  return addMacros(ZERO, m, times)
}

export function roundMacros(m: Macros): Macros {
  return { calories: Math.round(m.calories), protein: Math.round(m.protein), carbs: Math.round(m.carbs), fat: Math.round(m.fat) }
}

/** Everything eaten on one day. */
export function dayEntries(food: FoodState, date: string): FoodEntry[] {
  return food.entries.filter((e) => e.date === date)
}

export function dayTotals(food: FoodState, date: string): Macros & { cost: number } {
  return dayEntries(food, date).reduce((t, e) => ({ ...addMacros(t, e), cost: t.cost + e.cost }), { ...ZERO, cost: 0 })
}

/** Calories are "on target" within 10% either way. */
export function caloriesOnTarget(eaten: number, target: number): boolean {
  return target > 0 && eaten >= target * 0.9 && eaten <= target * 1.1
}

/** Average cost per meal over the last 7 days (meals with a cost only). */
export function costPerMeal(food: FoodState, today: string): { meals: number; average: number; total: number } {
  const from = addDays(today, -6)
  const list = food.entries.filter((e) => e.date >= from && e.date <= today && e.cost > 0)
  const total = list.reduce((s, e) => s + e.cost, 0)
  return { meals: list.length, total, average: list.length ? total / list.length : 0 }
}

// ----- Recipes -----

export function ingredientById(food: FoodState, id: string): Ingredient | undefined {
  return food.ingredients.find((i) => i.id === id)
}

/** Whole-recipe and per-serving cost and macros, from the ingredients' saved prices and macros. */
export function recipeInfo(food: FoodState, recipe: Recipe) {
  let cost = 0
  let macros = ZERO
  for (const item of recipe.items) {
    const ing = ingredientById(food, item.ingredientId)
    if (!ing) continue
    cost += ing.price * item.qty
    macros = addMacros(macros, ing, item.qty)
  }
  const servings = Math.max(1, recipe.servings)
  return { cost, macros, perServing: { cost: cost / servings, macros: scaleMacros(macros, 1 / servings) } }
}

/** What's missing from the pantry to cook a recipe once. Empty list = you can make it. */
export function missingFor(food: FoodState, recipe: Recipe): Array<{ name: string; need: number; have: number; unit: string }> {
  const out: Array<{ name: string; need: number; have: number; unit: string }> = []
  for (const item of recipe.items) {
    const ing = ingredientById(food, item.ingredientId)
    if (!ing) {
      out.push({ name: 'Deleted ingredient', need: item.qty, have: 0, unit: '' })
      continue
    }
    if (ing.stock + 1e-9 < item.qty) out.push({ name: ing.name, need: item.qty, have: ing.stock, unit: ing.unit })
  }
  return out
}

/** "What can I make?": recipes where every ingredient is fully on hand (exact match). */
export function canMake(food: FoodState): Recipe[] {
  return food.recipes.filter((r) => r.items.length > 0 && missingFor(food, r).length === 0)
}

/** Take a recipe's ingredients out of the pantry. */
export function takeIngredients(ingredients: Ingredient[], recipe: Recipe, batches = 1): Ingredient[] {
  return ingredients.map((ing) => {
    const used = recipe.items.filter((i) => i.ingredientId === ing.id).reduce((s, i) => s + i.qty * batches, 0)
    return used ? { ...ing, stock: Math.max(0, Math.round((ing.stock - used) * 1000) / 1000) } : ing
  })
}

// ----- Expiring food -----

export interface ExpiringItem {
  kind: 'pantry' | 'leftover'
  id: string
  name: string
  expires: string
  daysLeft: number
}

/** Pantry items and leftovers that expire within `days` (or already have). */
export function expiringSoon(food: FoodState, today: string, days = 3): ExpiringItem[] {
  const out: ExpiringItem[] = []
  for (const i of food.ingredients) {
    if (!i.expires || i.stock <= 0) continue
    const left = daysBetween(today, i.expires)
    if (left <= days) out.push({ kind: 'pantry', id: i.id, name: i.name, expires: i.expires, daysLeft: left })
  }
  for (const l of food.leftovers) {
    if (l.servings <= 0) continue
    const left = daysBetween(today, l.expires)
    if (left <= days) out.push({ kind: 'leftover', id: l.id, name: `${l.name} (leftovers)`, expires: l.expires, daysLeft: left })
  }
  return out.sort((a, b) => a.daysLeft - b.daysLeft)
}

export function expiryText(daysLeft: number): string {
  if (daysLeft < 0) return `Expired ${-daysLeft} day${daysLeft === -1 ? '' : 's'} ago`
  if (daysLeft === 0) return 'Use today'
  if (daysLeft === 1) return 'Use by tomorrow'
  return `${daysLeft} days left`
}

export function leftoverFrom(recipe: Recipe, info: ReturnType<typeof recipeInfo>, servings: number, cooked: string, keepDays: number, id: string): Leftover {
  return {
    id,
    recipeId: recipe.id,
    name: recipe.name,
    servings,
    cost: info.perServing.cost,
    ...roundMacros(info.perServing.macros),
    cooked,
    expires: addDays(cooked, keepDays),
  }
}

/** Short number for quantities: 0.5, 2, 1.25. */
export function qtyText(n: number): string {
  return String(Math.round(n * 100) / 100)
}

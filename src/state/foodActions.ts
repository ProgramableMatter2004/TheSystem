// Every change to meals, recipes, the pantry and leftovers goes through these functions.
//
// Food XP has its own daily allotment (FOOD_DAILY_XP): logging meals, hitting protein and
// landing on your calorie target. Each reward has a claim key so it's paid once.
import type { CustomMeal, FoodEntry, FoodState, GameState, Ingredient, MealItem, MealSlot, Recipe, SavedFood, StatKey } from '../game/types'
import { goldFor, grantXp, toggleQuest } from './actions'
import { addExpense } from './moneyActions'
import { newId, prevMonth } from '../game/money'
import { addDays } from '../game/dates'
import { caloriesOnTarget, dayEntries, dayTotals, leftoverFrom, missingFor, recipeInfo, roundMacros, takeIngredients } from '../game/food'

export const FOOD_XP = {
  meal: 5, // each meal slot logged today (breakfast, lunch, dinner, snack): up to 20
  protein: 10, // protein target reached
  calories: 10, // calories within 10% of target (checked the next morning)
  cook: 10, // cooked at home (once a day), WLT
}
/** The most VIT a day of eating can pay. */
export const FOOD_DAILY_XP = FOOD_XP.meal * 4 + FOOD_XP.protein + FOOD_XP.calories

const setFood = (s: GameState, patch: Partial<FoodState>): GameState => ({ ...s, food: { ...s.food, ...patch } })

function reward(s: GameState, key: string, xp: number, stats: StatKey[]): GameState {
  if (s.food.claimed.includes(key)) return s
  const next = grantXp(s, xp, stats)
  return { ...next, gold: next.gold + goldFor(xp), food: { ...next.food, claimed: [...next.food.claimed, key] } }
}

function autoComplete(s: GameState, today: string, defId: string): GameState {
  const q = s.days[today]?.quests.find((x) => x.defId === defId && !x.done)
  return q ? toggleQuest(s, today, q.uid) : s
}

/** Food XP earned on a day (for the "x / 40" readout). */
export function foodXpOn(food: FoodState, date: string): number {
  let xp = 0
  for (const k of food.claimed) {
    if (k.startsWith(`meal:${date}:`)) xp += FOOD_XP.meal
    if (k === `protein:${date}`) xp += FOOD_XP.protein
    if (k === `cal:${date}`) xp += FOOD_XP.calories
  }
  return xp
}

// ----- Logging food -----

export type NewFood = Omit<FoodEntry, 'id'>

/**
 * Log something eaten. Today's entries pay meal XP and can hit the protein target.
 * `toBudget`: also log the cost as spending in the Money tab (Eating out or Groceries).
 */
export function logFood(s: GameState, today: string, e: NewFood, toBudget = false): GameState {
  if (!e.name.trim() || !(e.servings > 0)) return s
  const entry: FoodEntry = { ...e, ...roundMacros(e), name: e.name.trim(), id: newId('food') }
  let next = setFood(s, { entries: [...s.food.entries, entry] })
  if (toBudget && e.cost > 0) {
    next = addExpense(next, today, { date: e.date, amount: Math.round(e.cost * 100) / 100, categoryId: e.source === 'out' ? 'eating-out' : 'groceries', note: entry.name })
  }
  if (e.date !== today) return next
  next = reward(next, `meal:${today}:${e.meal}`, FOOD_XP.meal, ['VIT'])
  const target = next.profile?.macros.protein ?? 0
  if (target > 0 && dayTotals(next.food, today).protein >= target) {
    next = reward(next, `protein:${today}`, FOOD_XP.protein, ['VIT', 'STR'])
    next = autoComplete(next, today, 'protein')
  }
  return next
}

export function removeFood(s: GameState, id: string): GameState {
  return setFood(s, { entries: s.food.entries.filter((e) => e.id !== id) })
}

/**
 * The morning after: were yesterday's calories on target? Pays once. Runs when the app opens.
 * A day with nothing logged doesn't count.
 */
export function settleFoodDay(s: GameState, today: string): GameState {
  const day = addDays(today, -1)
  const key = `cal:${day}`
  if (s.food.claimed.includes(key) || s.food.claimed.includes(`calchecked:${day}`)) return s
  const target = s.profile?.macros.calories ?? 0
  // A Cheat Meal Pass day counts as on target.
  const cheat = s.rewards?.cheatMealDates.includes(day)
  if (dayEntries(s.food, day).length > 0 && (cheat || caloriesOnTarget(dayTotals(s.food, day).calories, target))) {
    return reward(s, key, FOOD_XP.calories, ['VIT', 'DIS'])
  }
  return setFood(s, { claimed: [...s.food.claimed, `calchecked:${day}`] })
}

// ----- Saved foods (one-tap) -----

export function saveFood(s: GameState, f: Omit<SavedFood, 'id'> & { id?: string }): GameState {
  if (!f.name.trim()) return s
  const food: SavedFood = { ...f, name: f.name.trim(), id: f.id ?? newId('sf') }
  const exists = s.food.saved.some((x) => x.id === food.id || x.name.toLowerCase() === food.name.toLowerCase())
  return setFood(s, {
    saved: exists ? s.food.saved.map((x) => (x.id === food.id || x.name.toLowerCase() === food.name.toLowerCase() ? { ...food, id: x.id } : x)) : [...s.food.saved, food],
  })
}

export function removeSaved(s: GameState, id: string): GameState {
  return setFood(s, { saved: s.food.saved.filter((x) => x.id !== id) })
}

export function logSaved(s: GameState, today: string, id: string, meal: MealSlot, servings = 1): GameState {
  const f = s.food.saved.find((x) => x.id === id)
  if (!f) return s
  return logFood(s, today, {
    date: today,
    meal,
    name: f.name,
    servings,
    calories: f.calories * servings,
    protein: f.protein * servings,
    carbs: f.carbs * servings,
    fat: f.fat * servings,
    cost: f.cost * servings,
    source: f.source,
  })
}

// ----- Saved meals (several foods, one tap) -----

/** Save a meal from its foods. Saving with the same name replaces the old one. */
export function saveMeal(s: GameState, name: string, items: MealItem[]): GameState {
  const clean = name.trim()
  if (!clean || items.length === 0) return s
  const old = s.food.meals.find((m) => m.name.toLowerCase() === clean.toLowerCase())
  const meal: CustomMeal = { id: old?.id ?? newId('meal'), name: clean, items: items.map((i) => ({ ...i, ...roundMacros(i) })) }
  return setFood(s, { meals: old ? s.food.meals.map((m) => (m.id === old.id ? meal : m)) : [...s.food.meals, meal] })
}

/** The foods logged in one meal slot on a day, ready to save as a meal. */
export function itemsFromSlot(food: FoodState, date: string, slot: MealSlot): MealItem[] {
  return dayEntries(food, date)
    .filter((e) => e.meal === slot)
    .map((e) => ({ name: e.name, servings: e.servings, cost: e.cost, source: e.source, calories: e.calories, protein: e.protein, carbs: e.carbs, fat: e.fat }))
}

/** Log every food in a saved meal to one meal slot. Meal XP still pays once per slot. */
export function logMeal(s: GameState, today: string, id: string, slot: MealSlot): GameState {
  const meal = s.food.meals.find((m) => m.id === id)
  if (!meal) return s
  return meal.items.reduce((next, item) => logFood(next, today, { ...item, date: today, meal: slot }), s)
}

export function removeMeal(s: GameState, id: string): GameState {
  return setFood(s, { meals: s.food.meals.filter((m) => m.id !== id) })
}

// ----- Pantry -----

export function saveIngredient(s: GameState, ing: Omit<Ingredient, 'id'> & { id?: string }): GameState {
  if (!ing.name.trim() || !ing.unit.trim()) return s
  const item: Ingredient = { ...ing, name: ing.name.trim(), unit: ing.unit.trim(), id: ing.id ?? newId('ing'), stock: Math.max(0, ing.stock) }
  const exists = s.food.ingredients.some((x) => x.id === item.id)
  return setFood(s, { ingredients: exists ? s.food.ingredients.map((x) => (x.id === item.id ? item : x)) : [...s.food.ingredients, item] })
}

/** Delete an ingredient and take it out of every recipe. */
export function removeIngredient(s: GameState, id: string): GameState {
  return setFood(s, {
    ingredients: s.food.ingredients.filter((x) => x.id !== id),
    recipes: s.food.recipes.map((r) => ({ ...r, items: r.items.filter((i) => i.ingredientId !== id) })),
  })
}

/**
 * Bought more of something: adds to stock and updates the price per unit
 * (that new price is reused by every recipe). Can also log it as Groceries spending.
 */
export function buyIngredient(s: GameState, today: string, id: string, buy: { qty: number; total: number; expires: string; toBudget: boolean }): GameState {
  const ing = s.food.ingredients.find((x) => x.id === id)
  if (!ing || !(buy.qty > 0)) return s
  let next = setFood(s, {
    ingredients: s.food.ingredients.map((x) =>
      x.id === id
        ? { ...x, stock: Math.round((x.stock + buy.qty) * 1000) / 1000, price: buy.total > 0 ? buy.total / buy.qty : x.price, expires: buy.expires || x.expires }
        : x,
    ),
  })
  if (buy.toBudget && buy.total > 0) next = addExpense(next, today, { date: today, amount: buy.total, categoryId: 'groceries', note: ing.name })
  return next
}

export function setStock(s: GameState, id: string, stock: number): GameState {
  return setFood(s, { ingredients: s.food.ingredients.map((x) => (x.id === id ? { ...x, stock: Math.max(0, stock), expires: stock > 0 ? x.expires : '' } : x)) })
}

// ----- Recipes and cooking -----

export function saveRecipe(s: GameState, r: Omit<Recipe, 'id'> & { id?: string }): GameState {
  if (!r.name.trim()) return s
  const recipe: Recipe = { ...r, name: r.name.trim(), servings: Math.max(1, Math.round(r.servings) || 1), items: r.items.filter((i) => i.qty > 0), id: r.id ?? newId('rcp') }
  const exists = s.food.recipes.some((x) => x.id === recipe.id)
  return setFood(s, { recipes: exists ? s.food.recipes.map((x) => (x.id === recipe.id ? recipe : x)) : [...s.food.recipes, recipe] })
}

export function removeRecipe(s: GameState, id: string): GameState {
  return setFood(s, { recipes: s.food.recipes.filter((r) => r.id !== id) })
}

/**
 * Cook a recipe: uses its ingredients from the pantry, logs `eatNow` servings as a meal,
 * and puts the rest in the fridge as leftovers. Pays WLT for cooking at home.
 * Missing ingredients block cooking unless `force` (cook anyway; stock just goes to 0).
 */
export function cookRecipe(s: GameState, today: string, id: string, opts: { eatNow: number; meal: MealSlot; force?: boolean }): GameState {
  const recipe = s.food.recipes.find((r) => r.id === id)
  if (!recipe) return s
  if (!opts.force && missingFor(s.food, recipe).length > 0) return s
  const info = recipeInfo(s.food, recipe)
  const eat = Math.max(0, Math.min(recipe.servings, opts.eatNow))
  const rest = recipe.servings - eat
  const leftovers = rest > 0 ? [...s.food.leftovers, leftoverFrom(recipe, info, rest, today, s.food.leftoverDays, newId('lo'))] : s.food.leftovers
  let next = setFood(s, { ingredients: takeIngredients(s.food.ingredients, recipe), leftovers })
  if (eat > 0) {
    const m = info.perServing.macros
    next = logFood(next, today, {
      date: today, meal: opts.meal, name: recipe.name, servings: eat, source: 'home', recipeId: recipe.id,
      calories: m.calories * eat, protein: m.protein * eat, carbs: m.carbs * eat, fat: m.fat * eat, cost: info.perServing.cost * eat,
    })
  }
  next = reward(next, `cook:${today}`, FOOD_XP.cook, ['WLT', 'VIT'])
  return autoComplete(next, today, 'cook-home')
}

/** Eat one serving of leftovers: logs it and takes it out of the fridge. Counts as cooking at home. */
export function eatLeftover(s: GameState, today: string, id: string, meal: MealSlot): GameState {
  const l = s.food.leftovers.find((x) => x.id === id)
  if (!l || l.servings <= 0) return s
  const servings = l.servings - 1
  let next = setFood(s, { leftovers: servings > 0 ? s.food.leftovers.map((x) => (x.id === id ? { ...x, servings } : x)) : s.food.leftovers.filter((x) => x.id !== id) })
  next = logFood(next, today, {
    date: today, meal, name: l.name, servings: 1, source: 'leftover', recipeId: l.recipeId,
    calories: l.calories, protein: l.protein, carbs: l.carbs, fat: l.fat, cost: l.cost,
  })
  return autoComplete(next, today, 'cook-home')
}

export function removeLeftover(s: GameState, id: string): GameState {
  return setFood(s, { leftovers: s.food.leftovers.filter((x) => x.id !== id) })
}

export function setLeftoverDays(s: GameState, days: number): GameState {
  return setFood(s, { leftoverDays: Math.max(1, Math.min(14, Math.round(days) || 4)) })
}

/** Grocery money spent this month and last, from the Money tab (Groceries category). */
export function groceriesSpent(s: GameState, month: string): { now: number; before: number } {
  const sum = (m: string) => s.money.expenses.filter((e) => e.categoryId === 'groceries' && e.date.startsWith(m)).reduce((t, e) => t + e.amount, 0)
  return { now: sum(month), before: sum(prevMonth(month)) }
}

// Budget, bills, savings and debt math. Pure functions only (no React), so they are easy to test.
import type { Bill, BudgetCategory, Debt, Expense, MoneyState, PaySettings } from './types'
import { addDays, daysBetween, monthOf, parseKey, dateKey } from './dates'

export const DEFAULT_CATEGORIES: BudgetCategory[] = [
  { id: 'bills', name: 'Bills', limit: 0 },
  { id: 'groceries', name: 'Groceries', limit: 0 },
  { id: 'eating-out', name: 'Eating out', limit: 0 },
  { id: 'gas', name: 'Gas & transport', limit: 0 },
  { id: 'fun', name: 'Fun', limit: 0 },
  { id: 'personal', name: 'Personal & home', limit: 0 },
  { id: 'other', name: 'Other', limit: 0 },
]

/** A Sunday close to `today`, used as the first pay-period guess until the Player sets their own. */
export function defaultPay(today: string): PaySettings {
  const dow = parseKey(today).getDay()
  return {
    filingStatus: 'single',
    stateAllowances: 1,
    customStatePct: 0,
    localTaxPct: 0,
    retirementPerCheck: 0,
    insurancePerCheck: 0,
    afterTaxPerCheck: 0,
    overtimeAfter: 40,
    overtimeRate: 1.5,
    weekStartsOn: 0,
    periodAnchor: addDays(today, -dow),
    payLagDays: 5,
    datesConfirmed: false,
  }
}

export function newMoney(today: string, savingsGoal = 0): MoneyState {
  return {
    pay: defaultPay(today),
    shifts: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    expenses: [],
    income: [],
    bills: [],
    goals: savingsGoal > 0 ? [{ id: 'goal-main', name: 'Savings', target: savingsGoal, saved: 0, history: [] }] : [],
    debts: [],
    debtExtra: 0,
    debtStrategy: 'avalanche',
    claimed: [],
  }
}

/** Short unique id for new entries. */
export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

export const money = (n: number, cents = true) =>
  `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`

// ----- Budget -----

/** Spending per category for one month ('YYYY-MM'). */
export function spentByCategory(expenses: Expense[], month: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const e of expenses) {
    if (monthOf(e.date) !== month) continue
    out[e.categoryId] = (out[e.categoryId] ?? 0) + e.amount
  }
  return out
}

export function totalSpent(expenses: Expense[], month: string): number {
  return expenses.filter((e) => monthOf(e.date) === month).reduce((s, e) => s + e.amount, 0)
}

/** 'ok' under 80%, 'close' from 80%, 'over' past the limit. No limit = always 'ok'. */
export function limitStatus(spent: number, limit: number): 'ok' | 'close' | 'over' {
  if (limit <= 0) return 'ok'
  if (spent > limit) return 'over'
  if (spent >= limit * 0.8) return 'close'
  return 'ok'
}

/** Previous month as 'YYYY-MM'. */
export function prevMonth(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return dateKey(new Date(y, m - 2, 1)).slice(0, 7)
}

/** Was every category with a limit kept at or under it? null if no limits were set or nothing was logged. */
export function underBudget(state: MoneyState, month: string): boolean | null {
  const limited = state.categories.filter((c) => c.limit > 0)
  if (limited.length === 0) return null
  if (!state.expenses.some((e) => monthOf(e.date) === month)) return null
  const spent = spentByCategory(state.expenses, month)
  return limited.every((c) => (spent[c.id] ?? 0) <= c.limit)
}

// ----- Bills -----

/** The due date of a bill in a given month (day 31 becomes the 30th in a 30-day month). */
export function dueDateIn(bill: Pick<Bill, 'dueDay'>, month: string): string {
  const [y, m] = month.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return dateKey(new Date(y, m - 1, Math.min(Math.max(1, bill.dueDay), last)))
}

export interface BillStatus {
  bill: Bill
  /** The month this status is about (this month, unless it's paid and we're looking ahead). */
  month: string
  due: string
  daysLeft: number // negative = overdue
  paid: boolean
}

/** This month's status for a bill: paid, due soon, or overdue. */
export function billStatus(bill: Bill, today: string): BillStatus {
  const month = monthOf(today)
  const due = dueDateIn(bill, month)
  return { bill, month, due, daysLeft: daysBetween(today, due), paid: month in bill.paid }
}

/** Unpaid bills due within `days` days (or overdue), soonest first. */
export function billsDueSoon(bills: Bill[], today: string, days = 3): BillStatus[] {
  return bills
    .map((b) => billStatus(b, today))
    .filter((s) => !s.paid && s.daysLeft <= days)
    .sort((a, b) => a.daysLeft - b.daysLeft)
}

export function monthlyBillsTotal(bills: Bill[]): number {
  return bills.reduce((s, b) => s + b.amount, 0)
}

// ----- Debt -----

export interface PayoffPlan {
  months: number // Infinity if the payment never beats the interest
  interest: number
}

/** Months and total interest to pay off one balance with a fixed monthly payment. */
export function payoff(balance: number, aprPct: number, monthly: number): PayoffPlan {
  let bal = balance
  let interest = 0
  let months = 0
  const r = aprPct / 100 / 12
  if (bal <= 0) return { months: 0, interest: 0 }
  if (monthly <= bal * r) return { months: Infinity, interest: Infinity }
  while (bal > 0.005 && months < 1200) {
    const i = bal * r
    interest += i
    bal = bal + i - monthly
    months++
  }
  return { months, interest: Math.round(interest * 100) / 100 }
}

/** Order debts for paying off: avalanche = highest interest first, snowball = smallest balance first. */
export function payoffOrder(debts: Debt[], strategy: 'avalanche' | 'snowball'): Debt[] {
  const open = debts.filter((d) => d.balance > 0)
  return [...open].sort((a, b) => (strategy === 'avalanche' ? b.apr - a.apr || a.balance - b.balance : a.balance - b.balance || b.apr - a.apr))
}

/**
 * Pay every debt's minimum, put the extra on the first debt in the order, and roll each
 * finished debt's payment into the next. Returns months until debt-free and total interest.
 */
export function payoffAll(debts: Debt[], extra: number, strategy: 'avalanche' | 'snowball'): PayoffPlan & { order: string[] } {
  const order = payoffOrder(debts, strategy)
  const bal = new Map(order.map((d) => [d.id, d.balance]))
  const budget = order.reduce((s, d) => s + d.minPayment, 0) + Math.max(0, extra)
  let months = 0
  let interest = 0
  if (order.length === 0) return { months: 0, interest: 0, order: [] }
  while ([...bal.values()].some((b) => b > 0.005) && months < 1200) {
    months++
    // Interest first.
    for (const d of order) {
      const b = bal.get(d.id)!
      if (b <= 0) continue
      const i = (b * d.apr) / 100 / 12
      interest += i
      bal.set(d.id, b + i)
    }
    // Minimums, then everything left goes to the first unpaid debt in the order.
    let left = budget
    for (const d of order) {
      const b = bal.get(d.id)!
      if (b <= 0) continue
      const pay = Math.min(b, d.minPayment, left)
      bal.set(d.id, b - pay)
      left -= pay
    }
    for (const d of order) {
      if (left <= 0) break
      const b = bal.get(d.id)!
      if (b <= 0) continue
      const pay = Math.min(b, left)
      bal.set(d.id, b - pay)
      left -= pay
    }
  }
  const stuck = [...bal.values()].some((b) => b > 0.005)
  return { months: stuck ? Infinity : months, interest: stuck ? Infinity : Math.round(interest * 100) / 100, order: order.map((d) => d.id) }
}

/** "3 years 2 months" style text. */
export function monthsText(months: number): string {
  if (!Number.isFinite(months)) return 'never at this payment'
  if (months <= 0) return 'paid off'
  const y = Math.floor(months / 12)
  const m = months % 12
  return [y ? `${y} yr${y > 1 ? 's' : ''}` : '', m ? `${m} mo` : ''].filter(Boolean).join(' ')
}

/** Short date like "Dec 12". */
export function shortDate(key: string): string {
  return parseKey(key).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

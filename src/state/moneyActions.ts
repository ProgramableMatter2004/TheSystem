// Every change to the Money tab goes through these functions (same pattern as actions.ts):
// take the state, return a NEW state.
//
// WLT rewards: good money habits pay Wealth XP (and Gold). Each reward has a "claim key" so it
// can only be paid once (e.g. one "logged spending" reward per day), which stops farming by
// adding and deleting the same entry over and over.
import type { Bill, BudgetCategory, Debt, GameState, MoneyState, PaySettings, SavingsGoal } from '../game/types'
import { goldFor, grantXp, toggleQuest } from './actions'
import { newId, prevMonth, underBudget, billStatus } from '../game/money'
import { monthOf } from '../game/dates'

export const MONEY_XP = {
  logSpending: 5, // first expense logged each day
  logHours: 5, // first shift logged each day
  billOnTime: 10, // a bill marked paid on or before its due date
  billLate: 3, // paid, but late. Still better than not paying.
  saveDeposit: 10, // first savings deposit each day
  debtPayment: 15, // first debt payment each day
  goalReached: 100, // a savings goal filled
  debtCleared: 150, // a debt paid down to $0
  underBudgetMonth: 50, // every limit kept for a whole month
}

const setMoney = (s: GameState, patch: Partial<MoneyState>): GameState => ({ ...s, money: { ...s.money, ...patch } })

/** Pay a WLT reward once per claim key. */
function reward(s: GameState, key: string, xp: number): GameState {
  if (s.money.claimed.includes(key)) return s
  const next = grantXp(s, xp, ['WLT'])
  return { ...next, gold: next.gold + goldFor(xp), money: { ...next.money, claimed: [...next.money.claimed, key] } }
}

/** If today's quest list has this quest and it's not done yet, complete it. */
function autoComplete(s: GameState, today: string, defId: string): GameState {
  const q = s.days[today]?.quests.find((x) => x.defId === defId && !x.done)
  return q ? toggleQuest(s, today, q.uid) : s
}

// ----- Pay setup and hours -----

export function updatePay(s: GameState, patch: Partial<PaySettings>): GameState {
  return setMoney(s, { pay: { ...s.money.pay, ...patch } })
}

export function addShift(s: GameState, today: string, date: string, hours: number): GameState {
  if (!(hours > 0) || hours > 24) return s
  let next = setMoney(s, { shifts: [...s.money.shifts, { id: newId('shift'), date, hours }] })
  if (date <= today) next = reward(next, `hours:${today}`, MONEY_XP.logHours)
  return next
}

export function removeShift(s: GameState, id: string): GameState {
  return setMoney(s, { shifts: s.money.shifts.filter((x) => x.id !== id) })
}

// ----- Budget -----

export function addExpense(s: GameState, today: string, e: { date: string; amount: number; categoryId: string; note: string }): GameState {
  if (!(e.amount > 0)) return s
  const next = setMoney(s, { expenses: [...s.money.expenses, { ...e, id: newId('exp') }] })
  return reward(next, `spend:${today}`, MONEY_XP.logSpending)
}

export function removeExpense(s: GameState, id: string): GameState {
  const exp = s.money.expenses.find((e) => e.id === id)
  // Deleting a bill payment also un-marks that bill.
  const bills = exp?.billId
    ? s.money.bills.map((b) => (b.id === exp.billId ? { ...b, paid: Object.fromEntries(Object.entries(b.paid).filter(([, v]) => v !== id)) } : b))
    : s.money.bills
  return setMoney(s, { expenses: s.money.expenses.filter((e) => e.id !== id), bills })
}

export function addIncome(s: GameState, e: { date: string; amount: number; note: string }): GameState {
  if (!(e.amount > 0)) return s
  return setMoney(s, { income: [...s.money.income, { ...e, id: newId('inc') }] })
}

export function removeIncome(s: GameState, id: string): GameState {
  return setMoney(s, { income: s.money.income.filter((e) => e.id !== id) })
}

export function setCategory(s: GameState, cat: BudgetCategory): GameState {
  const exists = s.money.categories.some((c) => c.id === cat.id)
  return setMoney(s, { categories: exists ? s.money.categories.map((c) => (c.id === cat.id ? cat : c)) : [...s.money.categories, cat] })
}

/** Remove a category. Its expenses move to "Other" so no history is lost. */
export function removeCategory(s: GameState, id: string): GameState {
  if (id === 'other' || id === 'bills') return s
  return setMoney(s, {
    categories: s.money.categories.filter((c) => c.id !== id),
    expenses: s.money.expenses.map((e) => (e.categoryId === id ? { ...e, categoryId: 'other' } : e)),
  })
}

/**
 * Once a month ends, check it: every limit kept = +50 WLT. Runs when the app opens.
 * Only the month just before `today` is checked, and only once.
 */
export function settleMoneyMonth(s: GameState, today: string): GameState {
  const last = prevMonth(monthOf(today))
  const key = `month:${last}`
  if (s.money.claimed.includes(key) || s.money.claimed.includes(`checked:${last}`)) return s
  const ok = underBudget(s.money, last)
  if (ok) return reward(s, key, MONEY_XP.underBudgetMonth)
  return setMoney(s, { claimed: [...s.money.claimed, `checked:${last}`] })
}

// ----- Bills -----

export function saveBill(s: GameState, bill: Omit<Bill, 'id' | 'paid'> & { id?: string }): GameState {
  if (!bill.name.trim() || !(bill.amount >= 0)) return s
  if (bill.id) return setMoney(s, { bills: s.money.bills.map((b) => (b.id === bill.id ? { ...b, ...bill, id: b.id } : b)) })
  return setMoney(s, { bills: [...s.money.bills, { ...bill, id: newId('bill'), paid: {} }] })
}

export function removeBill(s: GameState, id: string): GameState {
  return setMoney(s, { bills: s.money.bills.filter((b) => b.id !== id) })
}

/** Mark this month's bill paid: logs it as a "Bills" expense and pays WLT XP. Tap again to undo. */
export function toggleBillPaid(s: GameState, today: string, id: string): GameState {
  const bill = s.money.bills.find((b) => b.id === id)
  if (!bill) return s
  const st = billStatus(bill, today)
  const month = st.month
  if (bill.paid[month]) return removeExpense(s, bill.paid[month])
  const expId = newId('exp')
  const next = setMoney(s, {
    expenses: [...s.money.expenses, { id: expId, date: today, amount: bill.amount, categoryId: 'bills', note: bill.name, billId: bill.id }],
    bills: s.money.bills.map((b) => (b.id === id ? { ...b, paid: { ...b.paid, [month]: expId } } : b)),
  })
  return reward(next, `bill:${id}:${month}`, st.daysLeft >= 0 ? MONEY_XP.billOnTime : MONEY_XP.billLate)
}

// ----- Savings goals -----

export function saveGoal(s: GameState, g: { id?: string; name: string; target: number }): GameState {
  if (!g.name.trim() || !(g.target > 0)) return s
  if (g.id) return setMoney(s, { goals: s.money.goals.map((x) => (x.id === g.id ? { ...x, name: g.name, target: g.target } : x)) })
  const goal: SavingsGoal = { id: newId('goal'), name: g.name, target: g.target, saved: 0, history: [] }
  return setMoney(s, { goals: [...s.money.goals, goal] })
}

export function removeGoal(s: GameState, id: string): GameState {
  return setMoney(s, { goals: s.money.goals.filter((g) => g.id !== id) })
}

/** Add to (positive) or take from (negative) a savings goal. */
export function moveSavings(s: GameState, today: string, id: string, amount: number): GameState {
  const goal = s.money.goals.find((g) => g.id === id)
  if (!goal || !amount) return s
  const saved = Math.max(0, Math.round((goal.saved + amount) * 100) / 100)
  let next = setMoney(s, {
    goals: s.money.goals.map((g) => (g.id === id ? { ...g, saved, history: [...g.history, { date: today, amount: saved - g.saved }] } : g)),
  })
  if (amount > 0) {
    next = reward(next, `save:${today}`, MONEY_XP.saveDeposit)
    if (amount >= 5) next = autoComplete(next, today, 'save-5')
    if (saved >= goal.target) next = reward(next, `goaldone:${id}`, MONEY_XP.goalReached)
  }
  return next
}

// ----- Debt -----

export function saveDebt(s: GameState, d: { id?: string; name: string; balance: number; apr: number; minPayment: number }): GameState {
  if (!d.name.trim() || !(d.balance >= 0)) return s
  if (d.id) {
    return setMoney(s, {
      debts: s.money.debts.map((x) =>
        x.id === d.id ? { ...x, name: d.name, apr: d.apr, minPayment: d.minPayment, balance: d.balance, startBalance: Math.max(x.startBalance, d.balance) } : x,
      ),
    })
  }
  const debt: Debt = { id: newId('debt'), name: d.name, startBalance: d.balance, balance: d.balance, apr: d.apr, minPayment: d.minPayment, history: [] }
  return setMoney(s, { debts: [...s.money.debts, debt] })
}

export function removeDebt(s: GameState, id: string): GameState {
  return setMoney(s, { debts: s.money.debts.filter((d) => d.id !== id) })
}

/** Log a payment: lowers the balance and pays WLT XP. */
export function payDebt(s: GameState, today: string, id: string, amount: number): GameState {
  const debt = s.money.debts.find((d) => d.id === id)
  if (!debt || !(amount > 0)) return s
  const balance = Math.max(0, Math.round((debt.balance - amount) * 100) / 100)
  let next = setMoney(s, {
    debts: s.money.debts.map((d) => (d.id === id ? { ...d, balance, history: [...d.history, { date: today, amount: debt.balance - balance }] } : d)),
  })
  next = reward(next, `debt:${today}`, MONEY_XP.debtPayment)
  if (balance === 0) next = reward(next, `debtdone:${id}`, MONEY_XP.debtCleared)
  return next
}

export function setDebtPlan(s: GameState, patch: Partial<Pick<MoneyState, 'debtExtra' | 'debtStrategy'>>): GameState {
  return setMoney(s, patch)
}

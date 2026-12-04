import { describe, expect, it } from 'vitest'
import { bracketTax, FEDERAL_BRACKETS, paycheckTaxes } from '../tax'
import { nextPayPeriod, periodFor, previewPaycheck, splitShifts, netPerOvertimeHour, overtimeHoursFor } from '../pay'
import { billStatus, defaultPay, dueDateIn, payoff, payoffAll, underBudget, newMoney } from '../money'
import { completeAwakening, newGame } from '../../state/actions'
import { addExpense, moveSavings, payDebt, saveBill, saveDebt, saveGoal, settleMoneyMonth, setCategory, toggleBillPaid, MONEY_XP } from '../../state/moneyActions'
import { migrate } from '../../state/storage'
import type { Debt, PaySettings, Profile, Shift } from '../types'

const profile: Profile = {
  name: 'Tester', age: 25, heightIn: 70, weightLb: 180, goalWeightLb: 170,
  payType: 'hourly', hourlyWage: 20, salary: 0, hoursPerWeek: 40, paySchedule: 'biweekly',
  state: 'MI', savingsGoal: 1000, macros: { calories: 2400, protein: 170, carbs: 250, fat: 80 },
}
const DAY = '2026-12-04' // a Friday
// Pay periods start on Sunday Nov 22, 2026; paid 5 days after each ends.
const pay: PaySettings = { ...defaultPay(DAY), periodAnchor: '2026-11-22', payLagDays: 5 }
const started = () => completeAwakening(newGame(), profile, DAY)

describe('taxes', () => {
  it('runs the federal brackets', () => {
    expect(bracketTax(0, FEDERAL_BRACKETS.single)).toBe(0)
    expect(bracketTax(12_400, FEDERAL_BRACKETS.single)).toBeCloseTo(1240)
    expect(bracketTax(25_500, FEDERAL_BRACKETS.single)).toBeCloseTo(1240 + 13_100 * 0.12)
  })

  it('estimates a Michigan biweekly check ($20/h, 80 h, single)', () => {
    const t = paycheckTaxes({
      gross: 1600, periods: 26, filingStatus: 'single', state: 'MI', stateAllowances: 1,
      customStatePct: 0, localTaxPct: 0, retirement: 0, insurance: 0, afterTax: 0,
    })
    expect(t.federal).toBeCloseTo(108.15, 1)
    expect(t.socialSecurity).toBeCloseTo(99.2, 1)
    expect(t.medicare).toBeCloseTo(23.2, 1)
    expect(t.state).toBeCloseTo(58.36, 1)
    expect(t.net).toBeCloseTo(1311.09, 0)
  })

  it('has no state tax in Texas and uses the custom % elsewhere', () => {
    const base = { gross: 1000, periods: 26, filingStatus: 'single' as const, stateAllowances: 0, localTaxPct: 0, retirement: 0, insurance: 0, afterTax: 0 }
    expect(paycheckTaxes({ ...base, state: 'TX', customStatePct: 5 }).state).toBe(0)
    expect(paycheckTaxes({ ...base, state: 'OH', customStatePct: 3 }).state).toBeCloseTo(30)
  })

  it('401k lowers income tax but not Social Security', () => {
    const base = { gross: 1600, periods: 26, filingStatus: 'single' as const, state: 'MI', stateAllowances: 1, customStatePct: 0, localTaxPct: 0, insurance: 0, afterTax: 0 }
    const a = paycheckTaxes({ ...base, retirement: 0 })
    const b = paycheckTaxes({ ...base, retirement: 100 })
    expect(b.federal).toBeLessThan(a.federal)
    expect(b.socialSecurity).toBe(a.socialSecurity)
  })
})

describe('pay periods', () => {
  it('lines up biweekly periods from the anchor', () => {
    expect(periodFor(DAY, 'biweekly', pay)).toEqual({ start: '2026-11-22', end: '2026-12-05', payday: '2026-12-10' })
    expect(periodFor('2026-11-21', 'biweekly', pay).start).toBe('2026-11-08')
  })
  it('finds the next payday, even for a period that already ended', () => {
    // Dec 8: the Nov 22 - Dec 5 period ended but is paid Dec 10.
    expect(nextPayPeriod('2026-12-08', 'biweekly', pay).payday).toBe('2026-12-10')
    expect(nextPayPeriod('2026-12-11', 'biweekly', pay).payday).toBe('2026-12-24')
  })
  it('splits semimonthly at the 15th', () => {
    expect(periodFor('2026-02-20', 'semimonthly', pay)).toMatchObject({ start: '2026-02-16', end: '2026-02-28' })
  })
})

describe('hours and overtime', () => {
  const shifts: Shift[] = ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27'].map((date, i) => ({ id: `s${i}`, date, hours: 10 }))
  it('counts overtime past 40 hours in a work week', () => {
    const split = splitShifts(shifts, pay)
    expect(split.get('s3')).toEqual({ regular: 10, overtime: 0 })
    expect(split.get('s4')).toEqual({ regular: 0, overtime: 10 })
  })
  it('previews a check from logged hours with overtime pay', () => {
    const p = previewPaycheck(periodFor(DAY, 'biweekly', pay), profile, pay, shifts)
    expect(p.estimated).toBe(false)
    expect(p.regularHours).toBe(40)
    expect(p.overtimeHours).toBe(10)
    expect(p.taxes.gross).toBe(40 * 20 + 10 * 30)
  })
  it('falls back to expected hours when nothing is logged', () => {
    const p = previewPaycheck(periodFor(DAY, 'biweekly', pay), profile, pay, [])
    expect(p.estimated).toBe(true)
    expect(p.taxes.gross).toBe(1600)
  })
  it('suggests overtime hours for a goal', () => {
    const per = netPerOvertimeHour(periodFor(DAY, 'biweekly', pay), profile, pay, [])
    expect(per).toBeGreaterThan(20) // $30 gross per OT hour, minus taxes
    expect(per).toBeLessThan(30)
    expect(overtimeHoursFor(100, 25)).toBe(4)
    expect(overtimeHoursFor(110, 25)).toBe(4.5)
  })
})

describe('bills', () => {
  it('moves day 31 to the end of short months', () => {
    expect(dueDateIn({ dueDay: 31 }, '2026-02')).toBe('2026-02-28')
  })
  it('pays XP once when paid on time and logs it as spending', () => {
    let s = saveBill(started(), { name: 'Phone', amount: 60, dueDay: 10 })
    const id = s.money.bills[0].id
    expect(billStatus(s.money.bills[0], DAY).daysLeft).toBe(6)
    s = toggleBillPaid(s, DAY, id)
    expect(s.statXp.WLT).toBe(MONEY_XP.billOnTime)
    expect(s.money.expenses).toHaveLength(1)
    // Undo removes the expense; paying again doesn't pay XP twice.
    s = toggleBillPaid(s, DAY, id)
    expect(s.money.expenses).toHaveLength(0)
    s = toggleBillPaid(s, DAY, id)
    expect(s.statXp.WLT).toBe(MONEY_XP.billOnTime)
  })
})

describe('budget', () => {
  it('pays the logging reward once a day', () => {
    let s = addExpense(started(), DAY, { date: DAY, amount: 12, categoryId: 'fun', note: '' })
    s = addExpense(s, DAY, { date: DAY, amount: 5, categoryId: 'fun', note: '' })
    expect(s.statXp.WLT).toBe(MONEY_XP.logSpending)
  })
  it('rewards a month kept under every limit', () => {
    let s = setCategory(started(), { id: 'fun', name: 'Fun', limit: 100 })
    s = addExpense(s, DAY, { date: DAY, amount: 80, categoryId: 'fun', note: '' })
    expect(underBudget(s.money, '2026-12')).toBe(true)
    const before = s.statXp.WLT
    s = settleMoneyMonth(s, '2027-01-01')
    expect(s.statXp.WLT).toBe(before + MONEY_XP.underBudgetMonth)
    expect(settleMoneyMonth(s, '2027-01-02').statXp.WLT).toBe(s.statXp.WLT)
  })
  it('gives nothing for a month over a limit', () => {
    let s = setCategory(started(), { id: 'fun', name: 'Fun', limit: 50 })
    s = addExpense(s, DAY, { date: DAY, amount: 80, categoryId: 'fun', note: '' })
    const before = s.statXp.WLT
    expect(settleMoneyMonth(s, '2027-01-01').statXp.WLT).toBe(before)
  })
})

describe('savings and debt', () => {
  it('starts with the savings goal from Awakening', () => {
    expect(started().money.goals[0]).toMatchObject({ target: 1000, saved: 0 })
  })
  it('rewards deposits and a filled goal', () => {
    let s = saveGoal(started(), { name: 'Trip', target: 50 })
    const id = s.money.goals[1].id
    s = moveSavings(s, DAY, id, 50)
    expect(s.money.goals[1].saved).toBe(50)
    expect(s.statXp.WLT).toBe(MONEY_XP.saveDeposit + MONEY_XP.goalReached)
  })
  it('lowers a debt and rewards clearing it', () => {
    let s = saveDebt(started(), { name: 'Card', balance: 100, apr: 20, minPayment: 25 })
    const id = s.money.debts[0].id
    s = payDebt(s, DAY, id, 100)
    expect(s.money.debts[0].balance).toBe(0)
    expect(s.statXp.WLT).toBe(MONEY_XP.debtPayment + MONEY_XP.debtCleared)
  })
  it('plans payoff with interest', () => {
    expect(payoff(1000, 0, 100).months).toBe(10)
    expect(payoff(1000, 24, 10).months).toBe(Infinity) // $10 never beats $20/month interest
    const debts: Debt[] = [
      { id: 'a', name: 'A', startBalance: 500, balance: 500, apr: 25, minPayment: 25, history: [] },
      { id: 'b', name: 'B', startBalance: 2000, balance: 2000, apr: 5, minPayment: 50, history: [] },
    ]
    const avalanche = payoffAll(debts, 100, 'avalanche')
    expect(avalanche.order).toEqual(['a', 'b'])
    expect(payoffAll(debts, 0, 'avalanche').months).toBeGreaterThan(avalanche.months)
    expect(payoffAll(debts, 100, 'snowball').order).toEqual(['a', 'b'])
  })
})

describe('old saves', () => {
  it('get a Money tab with their savings goal', () => {
    const old = { ...started() } as Record<string, unknown>
    delete old.money
    const m = migrate(old)
    expect(m.money.categories.length).toBeGreaterThan(0)
    expect(m.money.goals[0].target).toBe(1000)
    expect(newMoney(DAY).goals).toEqual([])
  })
})

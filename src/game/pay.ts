// Pay periods, the hours log, overtime, and the paycheck preview.
import type { PaySchedule, PaySettings, Profile, Shift } from './types'
import { addDays, daysBetween, parseKey, dateKey } from './dates'
import { paycheckTaxes, type TaxResult } from './tax'

export const PERIODS_PER_YEAR: Record<PaySchedule, number> = { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 }

export interface Period {
  start: string
  end: string
  payday: string
}

const lastDayOfMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate()

/** The pay period that contains `date`. */
export function periodFor(date: string, schedule: PaySchedule, pay: Pick<PaySettings, 'periodAnchor' | 'payLagDays'>): Period {
  let start: string
  let end: string
  if (schedule === 'weekly' || schedule === 'biweekly') {
    const len = schedule === 'weekly' ? 7 : 14
    const offset = daysBetween(pay.periodAnchor, date)
    const k = Math.floor(offset / len)
    start = addDays(pay.periodAnchor, k * len)
    end = addDays(start, len - 1)
  } else {
    const d = parseKey(date)
    const y = d.getFullYear()
    const m = d.getMonth()
    const last = lastDayOfMonth(y, m)
    if (schedule === 'monthly') {
      start = dateKey(new Date(y, m, 1))
      end = dateKey(new Date(y, m, last))
    } else if (d.getDate() <= 15) {
      start = dateKey(new Date(y, m, 1))
      end = dateKey(new Date(y, m, 15))
    } else {
      start = dateKey(new Date(y, m, 16))
      end = dateKey(new Date(y, m, last))
    }
  }
  return { start, end, payday: addDays(end, Math.max(0, pay.payLagDays)) }
}

/** The next payday on or after `today`, and the period it pays for. */
export function nextPayPeriod(today: string, schedule: PaySchedule, pay: Pick<PaySettings, 'periodAnchor' | 'payLagDays'>): Period {
  // Walk back far enough that a period which already ended may still be waiting to be paid.
  let p = periodFor(addDays(today, -Math.max(0, pay.payLagDays)), schedule, pay)
  while (p.payday < today) p = periodFor(addDays(p.end, 1), schedule, pay)
  return p
}

/** The first day of the work week that contains `date`. */
export function weekStart(date: string, weekStartsOn: number): string {
  const dow = parseKey(date).getDay()
  return addDays(date, -((dow - weekStartsOn + 7) % 7))
}

export interface SplitHours {
  regular: number
  overtime: number
}

/**
 * Split every shift into regular and overtime hours.
 * Overtime is counted per work week: once the week passes `overtimeAfter` hours, the rest is overtime.
 */
export function splitShifts(shifts: Shift[], pay: Pick<PaySettings, 'weekStartsOn' | 'overtimeAfter'>): Map<string, SplitHours> {
  const out = new Map<string, SplitHours>()
  const sorted = [...shifts].sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date.localeCompare(b.date)))
  const weekTotals = new Map<string, number>()
  for (const s of sorted) {
    const wk = weekStart(s.date, pay.weekStartsOn)
    const before = weekTotals.get(wk) ?? 0
    const hours = Math.max(0, s.hours)
    const regular = Math.max(0, Math.min(hours, pay.overtimeAfter - before))
    out.set(s.id, { regular, overtime: hours - regular })
    weekTotals.set(wk, before + hours)
  }
  return out
}

export interface Preview {
  period: Period
  regularHours: number
  overtimeHours: number
  /** True when no hours are logged for this period, so expected weekly hours were used. */
  estimated: boolean
  regularPay: number
  overtimePay: number
  taxes: TaxResult
}

type PayProfile = Pick<Profile, 'payType' | 'hourlyWage' | 'salary' | 'hoursPerWeek' | 'paySchedule' | 'state'>

/** Tax input for a gross amount, from the Player's settings. */
export function taxesFor(gross: number, profile: PayProfile, pay: PaySettings): TaxResult {
  return paycheckTaxes({
    gross,
    periods: PERIODS_PER_YEAR[profile.paySchedule],
    filingStatus: pay.filingStatus,
    state: profile.state,
    stateAllowances: pay.stateAllowances,
    customStatePct: pay.customStatePct,
    localTaxPct: pay.localTaxPct,
    retirement: pay.retirementPerCheck,
    insurance: pay.insurancePerCheck,
    afterTax: pay.afterTaxPerCheck,
  })
}

/** Hours for a period with no shifts logged: expected weekly hours, overtime past the weekly limit. */
function expectedHours(period: Period, profile: PayProfile, pay: PaySettings): SplitHours {
  const weeks = (daysBetween(period.start, period.end) + 1) / 7
  const perWeekReg = Math.min(profile.hoursPerWeek, pay.overtimeAfter)
  const perWeekOt = Math.max(0, profile.hoursPerWeek - pay.overtimeAfter)
  return { regular: perWeekReg * weeks, overtime: perWeekOt * weeks }
}

/** Gross pay from hours. */
export function grossFromHours(regular: number, overtime: number, profile: PayProfile, pay: PaySettings) {
  const regularPay = regular * profile.hourlyWage
  const overtimePay = overtime * profile.hourlyWage * pay.overtimeRate
  return { regularPay, overtimePay, gross: regularPay + overtimePay }
}

/**
 * The paycheck for one period. Hourly: uses logged (and scheduled) shifts in the period,
 * or expected hours if nothing is logged. `extraOvertime` adds overtime hours for "what if" plans.
 */
export function previewPaycheck(
  period: Period,
  profile: PayProfile,
  pay: PaySettings,
  shifts: Shift[],
  extraOvertime = 0,
): Preview {
  if (profile.payType === 'salary') {
    const gross = profile.salary / PERIODS_PER_YEAR[profile.paySchedule]
    return { period, regularHours: 0, overtimeHours: 0, estimated: false, regularPay: gross, overtimePay: 0, taxes: taxesFor(gross, profile, pay) }
  }
  const inPeriod = shifts.filter((s) => s.date >= period.start && s.date <= period.end)
  let hours: SplitHours
  let estimated = false
  if (inPeriod.length === 0) {
    hours = expectedHours(period, profile, pay)
    estimated = true
  } else {
    // Overtime needs the whole work week, which can start before the period does.
    const split = splitShifts(shifts, pay)
    hours = { regular: 0, overtime: 0 }
    for (const s of inPeriod) {
      const h = split.get(s.id)!
      hours.regular += h.regular
      hours.overtime += h.overtime
    }
  }
  const overtime = hours.overtime + Math.max(0, extraOvertime)
  const { regularPay, overtimePay, gross } = grossFromHours(hours.regular, overtime, profile, pay)
  return {
    period,
    regularHours: hours.regular,
    overtimeHours: overtime,
    estimated,
    regularPay,
    overtimePay,
    taxes: taxesFor(gross, profile, pay),
  }
}

/** Take-home from one extra overtime hour on this check. */
export function netPerOvertimeHour(period: Period, profile: PayProfile, pay: PaySettings, shifts: Shift[]): number {
  const base = previewPaycheck(period, profile, pay, shifts).taxes.net
  const more = previewPaycheck(period, profile, pay, shifts, 1).taxes.net
  return Math.max(0, more - base)
}

/** Overtime hours (rounded up to the half hour) to take home `amount` more. */
export function overtimeHoursFor(amount: number, perHour: number): number {
  if (amount <= 0) return 0
  if (perHour <= 0) return Infinity
  return Math.ceil((amount / perHour) * 2) / 2
}

/** Hours in the work week that contains `date`. */
export function weekHours(shifts: Shift[], date: string, weekStartsOn: number): number {
  const start = weekStart(date, weekStartsOn)
  const end = addDays(start, 6)
  return shifts.filter((s) => s.date >= start && s.date <= end).reduce((sum, s) => sum + s.hours, 0)
}

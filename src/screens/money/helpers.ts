// Money helpers shared by several screens (kept out of component files for fast refresh).
import type { GameState } from '../../game/types'
import type { BillStatus } from '../../game/money'
import { nextPayPeriod, previewPaycheck } from '../../game/pay'
import { addDays, monthOf, parseKey } from '../../game/dates'

export function nextMonth(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}`
}

export function monthName(month: string): string {
  return parseKey(`${month}-01`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

/** Estimated take-home from every paycheck that lands in a month. */
export function paychecksInMonth(state: GameState, month: string): Array<{ payday: string; net: number }> {
  const profile = state.profile!
  const out: Array<{ payday: string; net: number }> = []
  let p = nextPayPeriod(`${month}-01`, profile.paySchedule, state.money.pay)
  while (monthOf(p.payday) === month && out.length < 6) {
    out.push({ payday: p.payday, net: previewPaycheck(p, profile, state.money.pay, state.money.shifts).taxes.net })
    p = nextPayPeriod(addDays(p.payday, 1), profile.paySchedule, state.money.pay)
  }
  return out
}

/** "Due in 2 days" / "Overdue 3 days" / "Paid". */
export function dueText(s: BillStatus): string {
  if (s.paid) return 'Paid'
  if (s.daysLeft === 0) return 'Due today'
  if (s.daysLeft === 1) return 'Due tomorrow'
  if (s.daysLeft < 0) return `Overdue ${-s.daysLeft} day${s.daysLeft === -1 ? '' : 's'}`
  return `Due in ${s.daysLeft} days`
}

export function dueColor(s: BillStatus): string | undefined {
  if (s.paid) return 'var(--ok)'
  if (s.daysLeft < 0) return 'var(--danger)'
  if (s.daysLeft <= 3) return 'var(--gold)'
  return undefined
}

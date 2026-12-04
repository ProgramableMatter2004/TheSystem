// Paycheck tax estimates. These are ESTIMATES, close to what an employer withholds, not tax advice.
//
// How it works: take one paycheck, pretend every check this year looks the same ("annualize"),
// work out the yearly tax, then divide it back down to one check. That is the same idea the IRS
// percentage method (Publication 15-T) uses.
//
// To add a state: add an entry to STATE_TAX below. States without an entry use the
// "custom state %" the Player types in Pay setup.
import type { FilingStatus } from './types'

/** Numbers for tax year 2026. Update these each January. */
export const TAX_YEAR = 2026

// IRS, tax year 2026 (Rev. Proc. 2025-32, includes the One Big Beautiful Bill changes).
export const STANDARD_DEDUCTION: Record<FilingStatus, number> = {
  single: 16_100,
  married: 32_200,
  head: 24_150,
}

/** [taxable income where the bracket starts, rate]. */
type Brackets = Array<[number, number]>

export const FEDERAL_BRACKETS: Record<FilingStatus, Brackets> = {
  single: [[0, 0.1], [12_400, 0.12], [50_400, 0.22], [105_700, 0.24], [201_775, 0.32], [256_225, 0.35], [640_600, 0.37]],
  married: [[0, 0.1], [24_800, 0.12], [100_800, 0.22], [211_400, 0.24], [403_550, 0.32], [512_450, 0.35], [768_700, 0.37]],
  head: [[0, 0.1], [17_700, 0.12], [67_450, 0.22], [105_700, 0.24], [201_750, 0.32], [256_200, 0.35], [640_600, 0.37]],
}

export const SOCIAL_SECURITY_RATE = 0.062
export const SOCIAL_SECURITY_WAGE_BASE = 184_500 // 2026
export const MEDICARE_RATE = 0.0145
export const ADDITIONAL_MEDICARE_RATE = 0.009 // on wages over $200,000 (employers withhold at this point for everyone)
export const ADDITIONAL_MEDICARE_START = 200_000

/** Federal "no tax on overtime" deduction (2025 to 2028): the extra "half" of time-and-a-half, up to this per year. */
export const OVERTIME_DEDUCTION_CAP: Record<FilingStatus, number> = { single: 12_500, married: 25_000, head: 12_500 }

/** A state's income tax rule. */
export type StateTaxRule =
  | { kind: 'none' }
  | { kind: 'flat'; rate: number; exemption: number; note?: string }

export const STATE_TAX: Record<string, StateTaxRule> = {
  // Michigan 2026: 4.25% flat, $5,900 per exemption claimed on the MI-W4.
  MI: { kind: 'flat', rate: 0.0425, exemption: 5_900, note: 'Michigan 4.25% flat' },
  // States with no tax on wages.
  AK: { kind: 'none' }, FL: { kind: 'none' }, NV: { kind: 'none' }, NH: { kind: 'none' }, SD: { kind: 'none' },
  TN: { kind: 'none' }, TX: { kind: 'none' }, WA: { kind: 'none' }, WY: { kind: 'none' },
}

/** Does the app know this state's tax rules, or does it need the Player's custom %? */
export function stateIsKnown(code: string): boolean {
  return code in STATE_TAX
}

/** Tax from a bracket table. */
export function bracketTax(taxable: number, brackets: Brackets): number {
  if (taxable <= 0) return 0
  let tax = 0
  for (let i = 0; i < brackets.length; i++) {
    const [start, rate] = brackets[i]
    const end = i + 1 < brackets.length ? brackets[i + 1][0] : Infinity
    if (taxable <= start) break
    tax += (Math.min(taxable, end) - start) * rate
  }
  return tax
}

/** The bracket rate the next dollar of taxable income lands in. */
export function marginalRate(taxable: number, brackets: Brackets): number {
  let rate = brackets[0][1]
  for (const [start, r] of brackets) if (taxable >= start) rate = r
  return rate
}

export interface TaxInput {
  /** Gross pay on this one check. */
  gross: number
  /** Paychecks per year (52, 26, 24 or 12). */
  periods: number
  filingStatus: FilingStatus
  state: string
  stateAllowances: number
  customStatePct: number
  localTaxPct: number
  retirement: number // per check
  insurance: number // per check
  afterTax: number // per check
}

export interface TaxResult {
  gross: number
  pretax: number
  federal: number
  socialSecurity: number
  medicare: number
  state: number
  local: number
  afterTax: number
  net: number
  /** The rate a little extra pay (like overtime) is taxed at, all taxes together. */
  marginal: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function paycheckTaxes(t: TaxInput): TaxResult {
  const P = t.periods
  const gross = Math.max(0, t.gross)
  const pretax = Math.min(gross, Math.max(0, t.retirement) + Math.max(0, t.insurance))

  // Federal income tax: yearly wages minus pre-tax money minus the standard deduction.
  const fedWages = (gross - pretax) * P
  const fedTaxable = fedWages - STANDARD_DEDUCTION[t.filingStatus]
  const brackets = FEDERAL_BRACKETS[t.filingStatus]
  const federal = bracketTax(fedTaxable, brackets) / P

  // Social Security and Medicare: health insurance lowers these, 401(k) does not.
  const ficaWages = Math.max(0, gross - Math.min(gross, Math.max(0, t.insurance)))
  const socialSecurity = (Math.min(ficaWages * P, SOCIAL_SECURITY_WAGE_BASE) * SOCIAL_SECURITY_RATE) / P
  const yearlyMedicareWages = ficaWages * P
  const medicare =
    (yearlyMedicareWages * MEDICARE_RATE + Math.max(0, yearlyMedicareWages - ADDITIONAL_MEDICARE_START) * ADDITIONAL_MEDICARE_RATE) / P

  // State income tax.
  const rule = STATE_TAX[t.state]
  let state = 0
  let stateRate = 0
  if (rule?.kind === 'flat') {
    state = (Math.max(0, fedWages - rule.exemption * Math.max(0, t.stateAllowances)) * rule.rate) / P
    stateRate = state > 0 ? rule.rate : 0
  } else if (!rule) {
    stateRate = Math.max(0, t.customStatePct) / 100
    state = (gross - pretax) * stateRate
  }

  const localRate = Math.max(0, t.localTaxPct) / 100
  const local = (gross - pretax) * localRate

  const afterTax = Math.max(0, t.afterTax)
  const net = gross - pretax - federal - socialSecurity - medicare - state - local - afterTax

  const fedMarginal = fedTaxable > 0 ? marginalRate(fedTaxable, brackets) : 0
  const ssMarginal = ficaWages * P < SOCIAL_SECURITY_WAGE_BASE ? SOCIAL_SECURITY_RATE : 0
  const marginal = fedMarginal + ssMarginal + MEDICARE_RATE + stateRate + localRate

  return {
    gross: round2(gross),
    pretax: round2(pretax),
    federal: round2(federal),
    socialSecurity: round2(socialSecurity),
    medicare: round2(medicare),
    state: round2(state),
    local: round2(local),
    afterTax: round2(afterTax),
    net: round2(net),
    marginal,
  }
}

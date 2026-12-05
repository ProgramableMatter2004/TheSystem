// Paycheck preview, hours log, overtime boost and pay setup.
import { useState } from 'react'
import { Panel, SysTag } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { addShift, removeShift, updatePay } from '../../state/moneyActions'
import { nextPayPeriod, netPerOvertimeHour, overtimeHoursFor, periodFor, previewPaycheck, splitShifts, weekHours, weekStart, type Preview } from '../../game/pay'
import { STATE_TAX, OVERTIME_DEDUCTION_CAP, TAX_YEAR, stateIsKnown } from '../../game/tax'
import { money, shortDate } from '../../game/money'
import { addDays, parseKey } from '../../game/dates'
import { US_STATES } from '../../data/usStates'
import type { FilingStatus } from '../../game/types'
import { DateField, Line, NumField, Row, WLT } from './shared'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const hrs = (n: number) => `${Math.round(n * 100) / 100} h`

/** The full paycheck breakdown. */
export function PaycheckBreakdown({ p, showHours = true }: { p: Preview; showHours?: boolean }) {
  const t = p.taxes
  return (
    <div>
      {showHours && p.regularHours + p.overtimeHours > 0 && (
        <>
          <Line label={`Regular ${hrs(p.regularHours)}`} value={money(p.regularPay)} />
          {p.overtimeHours > 0 && <Line label={`Overtime ${hrs(p.overtimeHours)}`} value={money(p.overtimePay)} color={WLT} />}
        </>
      )}
      <Line label="Gross pay" value={money(t.gross)} strong />
      {t.pretax > 0 && <Line sub label="Pre-tax (401k, insurance)" value={`-${money(t.pretax)}`} />}
      <Line sub label="Federal income tax" value={`-${money(t.federal)}`} />
      <Line sub label="Social Security" value={`-${money(t.socialSecurity)}`} />
      <Line sub label="Medicare" value={`-${money(t.medicare)}`} />
      <Line sub label="State income tax" value={`-${money(t.state)}`} />
      {t.local > 0 && <Line sub label="City tax" value={`-${money(t.local)}`} />}
      {t.afterTax > 0 && <Line sub label="After-tax deductions" value={`-${money(t.afterTax)}`} />}
      <Line label="Take-home" value={money(t.net)} strong color={WLT} />
    </div>
  )
}

function HoursLog() {
  const { state, today, update } = useGame()
  const { pay, shifts } = state.money
  const [date, setDate] = useState(today)
  const [hours, setHours] = useState(0)
  const [weekOf, setWeekOf] = useState(() => weekStart(today, pay.weekStartsOn))
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekOf, i))
  const split = splitShifts(shifts, pay)
  const total = weekHours(shifts, weekOf, pay.weekStartsOn)
  const ot = Math.max(0, total - pay.overtimeAfter)

  const add = () => {
    update((s) => addShift(s, today, date, hours))
    setHours(0)
  }

  return (
    <Panel title="Hours log" aside={`${hrs(total)}${ot ? ` · ${hrs(ot)} OT` : ''}`}>
      <div className="week-nav">
        <button className="chip" onClick={() => setWeekOf(addDays(weekOf, -7))} aria-label="Previous week">
          ←
        </button>
        <span className="mono">
          WEEK OF {shortDate(weekOf).toUpperCase()}
        </span>
        <button className="chip" onClick={() => setWeekOf(addDays(weekOf, 7))} aria-label="Next week">
          →
        </button>
      </div>
      <div className="week-grid">
        {days.map((d) => {
          const list = shifts.filter((s) => s.date === d)
          const dayTotal = list.reduce((a, s) => a + s.hours, 0)
          const dayOt = list.reduce((a, s) => a + (split.get(s.id)?.overtime ?? 0), 0)
          return (
            <button key={d} className={`week-day ${d === date ? 'on' : ''} ${d === today ? 'today' : ''} ${d > today ? 'future' : ''}`} onClick={() => setDate(d)}>
              <span className="mono">{DAYS[parseKey(d).getDay()].slice(0, 2).toUpperCase()}</span>
              <b>{dayTotal ? Math.round(dayTotal * 10) / 10 : '·'}</b>
              {dayOt > 0 && <span className="mono ot">OT</span>}
            </button>
          )
        })}
      </div>
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <DateField label={date > today ? 'Scheduled day' : 'Day worked'} value={date} onChange={setDate} />
        <NumField label="Hours" step={0.25} value={hours} onChange={setHours} />
      </div>
      <button className="btn block" disabled={!(hours > 0)} onClick={add}>
        {date > today ? 'Add to schedule' : 'Log hours'}
      </button>
      {shifts.filter((s) => s.date === date).length > 0 && (
        <div style={{ marginTop: 10 }}>
          {shifts
            .filter((s) => s.date === date)
            .map((s) => (
              <Row key={s.id} action={<button className="chip" onClick={() => update((st) => removeShift(st, s.id))}>Remove</button>}>
                {shortDate(s.date)} · {hrs(s.hours)}
                {(split.get(s.id)?.overtime ?? 0) > 0 && <span style={{ color: WLT }}> · {hrs(split.get(s.id)!.overtime)} overtime</span>}
              </Row>
            ))}
        </div>
      )}
      <p className="hint" style={{ marginBottom: 0 }}>
        Log days you worked and add days you're scheduled. Overtime counts past {pay.overtimeAfter} hours in a work week (starts {DAYS[pay.weekStartsOn]}).
      </p>
    </Panel>
  )
}

function OvertimeBoost() {
  const { state, today } = useGame()
  const profile = state.profile!
  const { pay, shifts, goals, debts } = state.money
  const period = nextPayPeriod(today, profile.paySchedule, pay)
  const perHour = netPerOvertimeHour(period, profile, pay, shifts)
  const [want, setWant] = useState(0)
  if (profile.payType !== 'hourly' || perHour <= 0) return null

  // Suggestions: the closest unfinished savings goal and the smallest debt.
  const goal = goals.filter((g) => g.saved < g.target).sort((a, b) => a.target - a.saved - (b.target - b.saved))[0]
  const debt = debts.filter((d) => d.balance > 0).sort((a, b) => a.balance - b.balance)[0]
  const ideas: Array<{ label: string; amount: number }> = []
  if (goal) ideas.push({ label: `Finish "${goal.name}"`, amount: goal.target - goal.saved })
  if (debt) ideas.push({ label: `Pay off "${debt.name}"`, amount: debt.balance })
  const wantHours = overtimeHoursFor(want, perHour)

  return (
    <Panel title="Overtime boost" aside={`${money(perHour)} / OT hour`}>
      <p style={{ marginTop: 0 }}>
        Each overtime hour this period adds about <b style={{ color: WLT }}>{money(perHour)}</b> to your take-home, after taxes.
      </p>
      {[4, 8].map((h) => (
        <Line key={h} label={`+${h} OT hours`} value={`+${money(perHour * h)}`} color={WLT} />
      ))}
      {ideas.map((i) => (
        <Line key={i.label} label={i.label} value={`${overtimeHoursFor(i.amount, perHour)} OT h`} />
      ))}
      <div style={{ marginTop: 12 }}>
        <NumField label="I want extra take-home of" suffix="$" value={want} onChange={setWant} />
        {want > 0 && (
          <p className="hint" style={{ margin: 0 }}>
            Work about <b style={{ color: WLT }}>{wantHours} overtime hours</b> (≈ {Math.ceil(wantHours / 2)} per week if biweekly).
          </p>
        )}
      </div>
    </Panel>
  )
}

function PaySetup() {
  const { state, update } = useGame()
  const profile = state.profile!
  const pay = state.money.pay
  const set = (patch: Parameters<typeof updatePay>[1]) => update((s) => updatePay(s, patch))
  const rule = STATE_TAX[profile.state]
  const stateName = US_STATES.find(([c]) => c === profile.state)?.[1] ?? profile.state
  const weekly = profile.paySchedule === 'weekly' || profile.paySchedule === 'biweekly'
  const example = periodFor(pay.periodAnchor, profile.paySchedule, pay)

  return (
    <Panel title="Pay setup">
      <p className="hint" style={{ marginTop: 0 }}>
        Wage, hours, pay schedule and state are in settings (the gear, top right) → Profile. Set these once so the paycheck matches your stub.
      </p>
      <p className="label">Pay dates</p>
      {weekly && <DateField label="First day of any pay period" value={pay.periodAnchor} onChange={(d) => set({ periodAnchor: d, datesConfirmed: true })} />}
      <NumField label="Payday is this many days after the period ends" step={1} value={pay.payLagDays} placeholder="0" onChange={(n) => set({ payLagDays: Math.round(n), datesConfirmed: true })} />
      <p className="hint" style={{ marginTop: -6 }}>
        Example: work {shortDate(example.start)} to {shortDate(example.end)}, paid {DAYS[parseKey(example.payday).getDay()]} {shortDate(example.payday)}.
      </p>
      {!pay.datesConfirmed && (
        <button className="btn ghost block" style={{ marginBottom: 14 }} onClick={() => set({ datesConfirmed: true })}>
          These dates are right
        </button>
      )}

      <p className="label">Taxes</p>
      <div className="field">
        <label>Filing status (your W-4)</label>
        <select value={pay.filingStatus} onChange={(e) => set({ filingStatus: e.target.value as FilingStatus })}>
          <option value="single">Single</option>
          <option value="married">Married filing jointly</option>
          <option value="head">Head of household</option>
        </select>
      </div>
      {rule?.kind === 'flat' && (
        <NumField label={`${stateName} exemptions (state W-4)`} step={1} value={pay.stateAllowances} onChange={(n) => set({ stateAllowances: Math.round(n) })} />
      )}
      {rule?.kind === 'none' && <p className="hint">{stateName} has no state income tax on wages.</p>}
      {!stateIsKnown(profile.state) && (
        <NumField label={`${stateName} tax rate estimate`} suffix="%" value={pay.customStatePct} onChange={(n) => set({ customStatePct: n })} />
      )}
      <NumField label="City income tax" suffix="% of pay, 0 if none" value={pay.localTaxPct} onChange={(n) => set({ localTaxPct: n })} />

      <p className="label">Taken out of each check</p>
      <NumField label="401(k) / retirement" suffix="$ per check" value={pay.retirementPerCheck} onChange={(n) => set({ retirementPerCheck: n })} />
      <NumField label="Health / dental / vision" suffix="$ per check" value={pay.insurancePerCheck} onChange={(n) => set({ insurancePerCheck: n })} />
      <NumField label="After-tax (dues, Roth, other)" suffix="$ per check" value={pay.afterTaxPerCheck} onChange={(n) => set({ afterTaxPerCheck: n })} />

      {profile.payType === 'hourly' && (
        <>
          <p className="label">Overtime</p>
          <div className="row">
            <NumField label="After hours / week" step={1} value={pay.overtimeAfter} onChange={(n) => set({ overtimeAfter: n || 40 })} />
            <NumField label="Pay rate ×" step={0.25} value={pay.overtimeRate} onChange={(n) => set({ overtimeRate: n || 1.5 })} />
          </div>
          <div className="field">
            <label>Work week starts on</label>
            <select value={pay.weekStartsOn} onChange={(e) => set({ weekStartsOn: Number(e.target.value) })}>
              {DAYS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </>
      )}
      <p className="hint" style={{ marginBottom: 0 }}>
        Estimates use {TAX_YEAR} IRS brackets and standard deduction{rule?.kind === 'flat' && rule.note ? `, ${rule.note}` : ''}. Real withholding can differ a little.
      </p>
    </Panel>
  )
}

export function PayTab() {
  const { state, today } = useGame()
  const profile = state.profile!
  const { pay, shifts } = state.money
  const period = nextPayPeriod(today, profile.paySchedule, pay)
  const p = previewPaycheck(period, profile, pay, shifts)
  const after = nextPayPeriod(addDays(period.payday, 1), profile.paySchedule, pay)
  const p2 = previewPaycheck(after, profile, pay, shifts)
  const daysAway = Math.round((parseKey(period.payday).getTime() - parseKey(today).getTime()) / 86_400_000)
  const otPremium = p.overtimeHours * profile.hourlyWage * (pay.overtimeRate - 1)

  return (
    <div className="stack">
      {!pay.datesConfirmed && (
        <Panel className="notice-panel">
          <SysTag>Set your pay dates</SysTag>
          <p style={{ margin: '8px 0 0' }}>Scroll to Pay setup and enter the first day of a pay period, so paydays line up with yours.</p>
        </Panel>
      )}
      <Panel hero title="Next paycheck" aside={daysAway === 0 ? 'TODAY' : `IN ${daysAway} DAY${daysAway === 1 ? '' : 'S'}`}>
        <div className="big-money" style={{ color: WLT }}>
          {money(p.taxes.net)}
        </div>
        <p className="hint" style={{ marginTop: 2 }}>
          Payday {shortDate(period.payday)} · for {shortDate(period.start)} to {shortDate(period.end)}
          {profile.payType === 'hourly' && (p.estimated ? ` · estimated from ${profile.hoursPerWeek} h/week` : ` · from ${hrs(p.regularHours + p.overtimeHours)} logged`)}
        </p>
        <PaycheckBreakdown p={p} />
        {otPremium > 0 && (
          <p className="hint" style={{ marginBottom: 0 }}>
            {money(otPremium)} of this is the overtime "half". Under the federal overtime deduction (through 2028) that part may be deducted when you
            file, up to {money(OVERTIME_DEDUCTION_CAP[pay.filingStatus], false)} a year, so you could get some of its tax back as a refund.
          </p>
        )}
      </Panel>

      {profile.payType === 'hourly' && <HoursLog />}
      <OvertimeBoost />

      <Panel title="Check after that" aside={`PAYDAY ${shortDate(after.payday).toUpperCase()}`}>
        <Line label="Take-home" value={money(p2.taxes.net)} strong color={WLT} />
        <Line sub label="Gross" value={money(p2.taxes.gross)} />
        {profile.payType === 'hourly' && <Line sub label="Hours" value={p2.estimated ? `${profile.hoursPerWeek} h/week (expected)` : hrs(p2.regularHours + p2.overtimeHours)} />}
      </Panel>

      <PaySetup />
    </div>
  )
}

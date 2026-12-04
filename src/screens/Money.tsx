// The Money tab: overview plus Pay, Budget, Bills, Savings and Debt sections.
// Manual entry only. Nothing here talks to a bank or leaves the phone.
import { useEffect, useRef, useState } from 'react'
import { Bar, Panel, SysTag } from '../components/ui'
import { useGame } from '../state/GameContext'
import { nextPayPeriod, previewPaycheck } from '../game/pay'
import { billsDueSoon, limitStatus, money, shortDate, spentByCategory, totalSpent } from '../game/money'
import { monthOf } from '../game/dates'
import { PayTab } from './money/Pay'
import { AddExpense, BudgetTab } from './money/Budget'
import { BillsTab } from './money/Bills'
import { dueColor, dueText, paychecksInMonth } from './money/helpers'
import { DebtTab, SavingsTab } from './money/Goals'
import { Line, WLT } from './money/shared'

type Section = 'overview' | 'pay' | 'budget' | 'bills' | 'savings' | 'debt'
const SECTIONS: Array<[Section, string]> = [
  ['overview', 'Overview'],
  ['pay', 'Pay & hours'],
  ['budget', 'Budget'],
  ['bills', 'Bills'],
  ['savings', 'Savings'],
  ['debt', 'Debt'],
]

function Overview({ go }: { go: (s: Section) => void }) {
  const { state, today } = useGame()
  const profile = state.profile!
  const m = state.money
  const [adding, setAdding] = useState(false)
  const period = nextPayPeriod(today, profile.paySchedule, m.pay)
  const check = previewPaycheck(period, profile, m.pay, m.shifts)
  const month = monthOf(today)
  const spent = totalSpent(m.expenses, month)
  const income = paychecksInMonth(state, month).reduce((s, c) => s + c.net, 0) + m.income.filter((i) => monthOf(i.date) === month).reduce((s, i) => s + i.amount, 0)
  const byCat = spentByCategory(m.expenses, month)
  const warnings = m.categories.filter((c) => limitStatus(byCat[c.id] ?? 0, c.limit) !== 'ok')
  const due = billsDueSoon(m.bills, today, 7)
  const goals = m.goals.filter((g) => g.saved < g.target).slice(0, 2)
  const debt = m.debts.reduce((s, d) => s + d.balance, 0)

  return (
    <div className="stack">
      <Panel hero title="Next paycheck" aside={`PAYDAY ${shortDate(period.payday).toUpperCase()}`}>
        <button className="tap-panel" onClick={() => go('pay')}>
          <div className="big-money" style={{ color: WLT }}>
            {money(check.taxes.net)}
          </div>
          <span className="hint">
            take-home from {money(check.taxes.gross)} gross{check.overtimeHours > 0 ? `, incl. ${Math.round(check.overtimeHours * 10) / 10} h overtime` : ''} →
          </span>
        </button>
      </Panel>

      {due.length > 0 && (
        <Panel title="Bills due" className="notice-panel">
          {due.map((s) => (
            <Line key={s.bill.id} label={s.bill.name} value={`${money(s.bill.amount)} · ${dueText(s)}`} color={dueColor(s)} />
          ))}
          <button className="link-btn" onClick={() => go('bills')}>
            OPEN BILLS →
          </button>
        </Panel>
      )}

      <Panel title="This month" aside={`${money(spent, false)} SPENT`}>
        <Bar value={income ? spent / income : 0} color={spent > income ? 'var(--danger)' : WLT} />
        <p className="hint" style={{ margin: '6px 0 8px' }}>
          {money(spent, false)} of about {money(income, false)} coming in.
        </p>
        {warnings.map((c) => (
          <Line
            key={c.id}
            label={c.name}
            value={`${money(byCat[c.id] ?? 0, false)} / ${money(c.limit, false)}`}
            color={limitStatus(byCat[c.id] ?? 0, c.limit) === 'over' ? 'var(--danger)' : 'var(--gold)'}
          />
        ))}
        {adding ? (
          <div style={{ marginTop: 10 }}>
            <AddExpense onDone={() => setAdding(false)} />
          </div>
        ) : (
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn" onClick={() => setAdding(true)}>
              + Spending
            </button>
            <button className="btn ghost" onClick={() => go('budget')}>
              Budget
            </button>
          </div>
        )}
      </Panel>

      {goals.length > 0 && (
        <Panel title="Savings">
          {goals.map((g) => (
            <div key={g.id} style={{ marginBottom: 10 }}>
              <Line label={g.name} value={`${money(g.saved, false)} / ${money(g.target, false)}`} />
              <Bar value={g.saved / g.target} color={WLT} />
            </div>
          ))}
          <button className="link-btn" onClick={() => go('savings')}>
            ADD TO SAVINGS →
          </button>
        </Panel>
      )}

      {debt > 0 && (
        <Panel title="Debt">
          <Line label="Still owed" value={money(debt)} color="var(--danger)" />
          <button className="link-btn" onClick={() => go('debt')}>
            PAYOFF PLAN →
          </button>
        </Panel>
      )}

      <Panel>
        <SysTag>Wealth XP</SysTag>
        <p className="hint" style={{ margin: '6px 0 0' }}>
          Log spending or hours, pay bills on time, save, and pay down debt to grow WLT. Everything stays on this phone.
        </p>
      </Panel>
    </div>
  )
}

export function Money() {
  const { state } = useGame()
  const [section, setSection] = useState<Section>('overview')
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)

  // Show "+10 WLT" whenever a money action pays Wealth XP.
  const lastWlt = useRef(state.statXp.WLT)
  useEffect(() => {
    const gained = state.statXp.WLT - lastWlt.current
    lastWlt.current = state.statXp.WLT
    if (gained > 0) setToast({ id: Date.now(), text: `+${gained} WLT XP` })
  }, [state.statXp.WLT])

  const go = (s: Section) => {
    setSection(s)
    window.scrollTo(0, 0)
  }

  return (
    <div className="stack">
      <div className="topline">
        <span>SYSTEM // MONEY</span>
        <span style={{ color: WLT }}>WLT</span>
      </div>
      <div className="section-tabs" role="tablist">
        {SECTIONS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={section === id} className={`chip ${section === id ? 'on' : ''}`} onClick={() => go(id)}>
            {label}
          </button>
        ))}
      </div>
      <div key={section} className="stack">
        {section === 'overview' && <Overview go={go} />}
        {section === 'pay' && <PayTab />}
        {section === 'budget' && <BudgetTab />}
        {section === 'bills' && <BillsTab />}
        {section === 'savings' && <SavingsTab />}
        {section === 'debt' && <DebtTab />}
      </div>
      {toast && (
        <div key={toast.id} className="toast" style={{ borderColor: WLT, color: WLT }} onAnimationEnd={() => setToast(null)}>
          {toast.text}
        </div>
      )}
    </div>
  )
}

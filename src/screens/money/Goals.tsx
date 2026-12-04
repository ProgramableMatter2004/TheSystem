// Savings goals and the debt payoff tracker.
import { useState } from 'react'
import { Bar, Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { moveSavings, payDebt, removeDebt, removeGoal, saveDebt, saveGoal, setDebtPlan, MONEY_XP } from '../../state/moneyActions'
import { money, monthsText, payoff, payoffAll } from '../../game/money'
import { parseKey } from '../../game/dates'
import type { Debt, SavingsGoal } from '../../game/types'
import { Line, NumField, WLT } from './shared'

/** The month a plan finishes, e.g. "Mar 2028". */
function finishMonth(today: string, months: number): string {
  if (!Number.isFinite(months)) return '-'
  const d = parseKey(today)
  d.setMonth(d.getMonth() + months)
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}

// ----- Savings -----

function GoalCard({ g }: { g: SavingsGoal }) {
  const { today, update } = useGame()
  const [amount, setAmount] = useState(0)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(g.name)
  const [target, setTarget] = useState(g.target)
  const done = g.saved >= g.target
  const move = (sign: 1 | -1) => {
    update((s) => moveSavings(s, today, g.id, sign * amount))
    setAmount(0)
  }

  return (
    <Panel hero={done} title={g.name} aside={done ? <span style={{ color: 'var(--ok)' }}>GOAL REACHED</span> : `${Math.floor((g.saved / g.target) * 100)}%`}>
      <div className="money-line strong">
        <span className="mono" style={{ color: WLT }}>
          {money(g.saved)}
        </span>
        <span className="mono hint">of {money(g.target, false)}</span>
      </div>
      <Bar value={g.saved / g.target} color={done ? 'var(--ok)' : WLT} />
      {editing ? (
        <div style={{ marginTop: 12 }}>
          <div className="field">
            <label>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <NumField label="Target" suffix="$" value={target} onChange={setTarget} />
          <div className="row">
            <button className="btn danger" onClick={() => update((s) => removeGoal(s, g.id))}>
              Delete
            </button>
            <button
              className="btn"
              onClick={() => {
                update((s) => saveGoal(s, { id: g.id, name: name.trim() || g.name, target: target || g.target }))
                setEditing(false)
              }}
            >
              Save
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="row" style={{ alignItems: 'flex-end', marginTop: 12 }}>
            <NumField label="Amount" suffix="$" value={amount} onChange={setAmount} />
            <button className="btn" style={{ marginBottom: 14 }} disabled={!(amount > 0)} onClick={() => move(1)}>
              Add
            </button>
            <button className="btn ghost" style={{ marginBottom: 14 }} disabled={!(amount > 0) || g.saved <= 0} onClick={() => move(-1)}>
              Take out
            </button>
          </div>
          <button className="link-btn" onClick={() => setEditing(true)}>
            EDIT GOAL
          </button>
        </>
      )}
    </Panel>
  )
}

export function SavingsTab() {
  const { state, update } = useGame()
  const [name, setName] = useState('')
  const [target, setTarget] = useState(0)
  const goals = state.money.goals
  const saved = goals.reduce((s, g) => s + g.saved, 0)

  return (
    <div className="stack">
      <div className="topline">
        <span>SAVINGS</span>
        <span style={{ color: WLT }}>{money(saved)} SAVED</span>
      </div>
      {goals.map((g) => (
        <GoalCard key={g.id} g={g} />
      ))}
      <Panel title="New goal">
        <div className="field">
          <label>Saving for</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Emergency fund" />
        </div>
        <NumField label="Target" suffix="$" value={target} onChange={setTarget} />
        <button
          className="btn block"
          disabled={!name.trim() || !(target > 0)}
          onClick={() => {
            update((s) => saveGoal(s, { name: name.trim(), target }))
            setName('')
            setTarget(0)
          }}
        >
          Add goal
        </button>
        <p className="hint" style={{ marginBottom: 0 }}>
          A deposit pays +{MONEY_XP.saveDeposit} WLT once a day. Filling a goal pays +{MONEY_XP.goalReached} WLT.
        </p>
      </Panel>
    </div>
  )
}

// ----- Debt -----

function DebtForm({ d, onDone }: { d?: Debt; onDone: () => void }) {
  const { update } = useGame()
  const [name, setName] = useState(d?.name ?? '')
  const [balance, setBalance] = useState(d?.balance ?? 0)
  const [apr, setApr] = useState(d?.apr ?? 0)
  const [minPayment, setMin] = useState(d?.minPayment ?? 0)
  return (
    <div>
      <div className="field">
        <label>Debt</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Credit card" />
      </div>
      <div className="row">
        <NumField label="Balance" suffix="$" value={balance} onChange={setBalance} />
        <NumField label="Interest" suffix="APR %" value={apr} onChange={setApr} />
      </div>
      <NumField label="Minimum payment" suffix="$ / month" value={minPayment} onChange={setMin} />
      <div className="row">
        {d ? (
          <button
            className="btn danger"
            onClick={() => {
              update((s) => removeDebt(s, d.id))
              onDone()
            }}
          >
            Delete
          </button>
        ) : (
          <button className="btn ghost" onClick={onDone}>
            Cancel
          </button>
        )}
        <button
          className="btn"
          disabled={!name.trim()}
          onClick={() => {
            update((s) => saveDebt(s, { id: d?.id, name: name.trim(), balance, apr, minPayment }))
            onDone()
          }}
        >
          Save
        </button>
      </div>
    </div>
  )
}

function DebtCard({ d }: { d: Debt }) {
  const { today, update } = useGame()
  const [amount, setAmount] = useState(0)
  const [editing, setEditing] = useState(false)
  const paidOff = d.balance <= 0
  const plan = payoff(d.balance, d.apr, d.minPayment)
  const paid = d.startBalance - d.balance

  return (
    <Panel hero={paidOff} title={d.name} aside={paidOff ? <span style={{ color: 'var(--ok)' }}>PAID OFF</span> : `${d.apr}% APR`}>
      {editing ? (
        <DebtForm d={d} onDone={() => setEditing(false)} />
      ) : (
        <>
          <div className="money-line strong">
            <span className="mono" style={{ color: paidOff ? 'var(--ok)' : 'var(--danger)' }}>
              {money(d.balance)}
            </span>
            <span className="mono hint">{money(paid, false)} paid</span>
          </div>
          <Bar value={d.startBalance ? paid / d.startBalance : 1} color="var(--ok)" />
          {!paidOff && (
            <>
              <p className="hint" style={{ margin: '8px 0 0' }}>
                Minimum {money(d.minPayment)}/mo: {monthsText(plan.months)}
                {Number.isFinite(plan.interest) && `, ${money(plan.interest, false)} interest`}.
              </p>
              <div className="row" style={{ alignItems: 'flex-end', marginTop: 12 }}>
                <NumField label="Payment" suffix="$" value={amount} onChange={setAmount} />
                <button
                  className="btn"
                  style={{ marginBottom: 14 }}
                  disabled={!(amount > 0)}
                  onClick={() => {
                    update((s) => payDebt(s, today, d.id, amount))
                    setAmount(0)
                  }}
                >
                  Log payment
                </button>
              </div>
            </>
          )}
          <button className="link-btn" onClick={() => setEditing(true)}>
            EDIT
          </button>
        </>
      )}
    </Panel>
  )
}

export function DebtTab() {
  const { state, today, update } = useGame()
  const [adding, setAdding] = useState(false)
  const { debts, debtExtra, debtStrategy } = state.money
  const open = debts.filter((d) => d.balance > 0)
  const total = open.reduce((s, d) => s + d.balance, 0)
  const plan = payoffAll(debts, debtExtra, debtStrategy)
  const minOnly = payoffAll(debts, 0, debtStrategy)
  const name = (id: string) => debts.find((d) => d.id === id)?.name ?? ''

  return (
    <div className="stack">
      <Panel hero title="Debt" aside={open.length ? `${open.length} OPEN` : undefined}>
        <div className="big-money" style={{ color: open.length ? 'var(--danger)' : 'var(--ok)' }}>
          {money(total)}
        </div>
        {open.length > 0 ? (
          <>
            <p className="hint" style={{ marginTop: 2 }}>
              Debt-free in <b style={{ color: WLT }}>{monthsText(plan.months)}</b> ({finishMonth(today, plan.months)}).
            </p>
            <div className="chips" style={{ marginBottom: 12 }}>
              <button className={`chip ${debtStrategy === 'avalanche' ? 'on' : ''}`} onClick={() => update((s) => setDebtPlan(s, { debtStrategy: 'avalanche' }))}>
                Highest interest first
              </button>
              <button className={`chip ${debtStrategy === 'snowball' ? 'on' : ''}`} onClick={() => update((s) => setDebtPlan(s, { debtStrategy: 'snowball' }))}>
                Smallest balance first
              </button>
            </div>
            <NumField label="Extra I can pay each month" suffix="$ on top of minimums" value={debtExtra} onChange={(n) => update((s) => setDebtPlan(s, { debtExtra: n }))} />
            {debtExtra > 0 && Number.isFinite(minOnly.months) && Number.isFinite(plan.months) && (
              <Line label="Saved vs. minimums only" value={`${money(minOnly.interest - plan.interest, false)} · ${monthsText(minOnly.months - plan.months)} sooner`} color="var(--ok)" />
            )}
            {Number.isFinite(plan.interest) && <Line sub label="Total interest on this plan" value={money(plan.interest, false)} />}
            <p className="label" style={{ marginTop: 12 }}>Pay in this order</p>
            <ol className="hint" style={{ margin: 0, paddingLeft: 20 }}>
              {plan.order.map((id) => (
                <li key={id}>{name(id)}</li>
              ))}
            </ol>
          </>
        ) : (
          <p className="hint" style={{ marginBottom: 0 }}>
            {debts.length ? 'Every debt is cleared. The System is impressed.' : 'No debts tracked. Add a card, loan or anything you owe.'}
          </p>
        )}
      </Panel>

      {debts.map((d) => (
        <DebtCard key={d.id} d={d} />
      ))}

      <Panel title="Add a debt">
        {adding ? (
          <DebtForm onDone={() => setAdding(false)} />
        ) : (
          <button className="btn ghost block" onClick={() => setAdding(true)}>
            Add a debt
          </button>
        )}
        <p className="hint" style={{ marginBottom: 0 }}>
          A payment pays +{MONEY_XP.debtPayment} WLT once a day. Paying a debt to $0 pays +{MONEY_XP.debtCleared} WLT.
        </p>
      </Panel>
    </div>
  )
}

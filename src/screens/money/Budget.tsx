// Monthly budget: limits per category, spending log, extra income.
import { useState } from 'react'
import { Bar, Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { addExpense, addIncome, removeCategory, removeExpense, removeIncome, setCategory } from '../../state/moneyActions'
import { limitStatus, money, newId, prevMonth, shortDate, spentByCategory, totalSpent } from '../../game/money'
import { monthOf } from '../../game/dates'
import { monthName, nextMonth, paychecksInMonth } from './helpers'
import { DateField, Line, NumField, Row, WLT } from './shared'

const STATUS_COLOR = { ok: 'var(--glow)', close: 'var(--gold)', over: 'var(--danger)' }




/** Quick expense entry. Used on the Budget tab and the Money overview. */
export function AddExpense({ onDone }: { onDone?: () => void }) {
  const { state, today, update } = useGame()
  const [amount, setAmount] = useState(0)
  const [cat, setCat] = useState(state.money.categories.find((c) => c.id !== 'bills')?.id ?? 'other')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(today)
  const save = () => {
    update((s) => addExpense(s, today, { date, amount, categoryId: cat, note: note.trim() }))
    setAmount(0)
    setNote('')
    onDone?.()
  }
  return (
    <div>
      <div className="row">
        <NumField label="Amount" suffix="$" value={amount} onChange={setAmount} />
        <DateField label="Date" value={date} onChange={setDate} />
      </div>
      <div className="chips" style={{ marginBottom: 12 }}>
        {state.money.categories.map((c) => (
          <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>
            {c.name}
          </button>
        ))}
      </div>
      <div className="field">
        <label>Note (optional)</label>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Gas station" />
      </div>
      <button className="btn block" disabled={!(amount > 0)} onClick={save}>
        Log spending
      </button>
    </div>
  )
}

function Limits({ month }: { month: string }) {
  const { state, update } = useGame()
  const [editing, setEditing] = useState(false)
  const [newName, setNewName] = useState('')
  const spent = spentByCategory(state.money.expenses, month)

  return (
    <Panel
      title="Spending limits"
      aside={
        <button className="link-btn" style={{ padding: 0 }} onClick={() => setEditing(!editing)}>
          {editing ? 'DONE' : 'EDIT'}
        </button>
      }
    >
      <div className="cat-list">
        {state.money.categories.map((c) => {
          const amt = spent[c.id] ?? 0
          const st = limitStatus(amt, c.limit)
          return (
            <div key={c.id} className="cat">
              {editing ? (
                <div className="row" style={{ alignItems: 'flex-end' }}>
                  <div className="field" style={{ flex: 2 }}>
                    <label>Name</label>
                    <input value={c.name} onChange={(e) => update((s) => setCategory(s, { ...c, name: e.target.value }))} />
                  </div>
                  <NumField label="Limit / month" value={c.limit} onChange={(n) => update((s) => setCategory(s, { ...c, limit: n }))} />
                  {c.id !== 'other' && c.id !== 'bills' && (
                    <button className="chip" style={{ flex: 'none', marginBottom: 14 }} onClick={() => update((s) => removeCategory(s, c.id))} aria-label={`Remove ${c.name}`}>
                      ✕
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="money-line">
                    <span>{c.name}</span>
                    <span className="mono" style={{ color: st === 'ok' ? undefined : STATUS_COLOR[st] }}>
                      {money(amt, false)}
                      {c.limit > 0 && <span className="hint"> / {money(c.limit, false)}</span>}
                    </span>
                  </div>
                  {c.limit > 0 && <Bar value={amt / c.limit} color={STATUS_COLOR[st]} />}
                  {st === 'over' && <span className="hint" style={{ color: 'var(--danger)' }}>Over by {money(amt - c.limit)}</span>}
                </>
              )}
            </div>
          )
        })}
      </div>
      {editing && (
        <div className="row" style={{ alignItems: 'flex-end', marginTop: 12 }}>
          <div className="field" style={{ flex: 2 }}>
            <label>New category</label>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Gym" />
          </div>
          <button
            className="btn"
            style={{ flex: 1, marginBottom: 14 }}
            disabled={!newName.trim()}
            onClick={() => {
              update((s) => setCategory(s, { id: newId('cat'), name: newName.trim(), limit: 0 }))
              setNewName('')
            }}
          >
            Add
          </button>
        </div>
      )}
      <p className="hint" style={{ marginBottom: 0 }}>
        Keep every limit for a whole month for +50 WLT. Leave a limit at 0 to just track it.
      </p>
    </Panel>
  )
}

function ExtraIncome({ month }: { month: string }) {
  const { state, today, update } = useGame()
  const [amount, setAmount] = useState(0)
  const [note, setNote] = useState('')
  const list = state.money.income.filter((i) => monthOf(i.date) === month)
  return (
    <Panel title="Other money in" aside={list.length ? money(list.reduce((s, i) => s + i.amount, 0)) : undefined}>
      {list.map((i) => (
        <Row key={i.id} action={<button className="chip" onClick={() => update((s) => removeIncome(s, i.id))}>Remove</button>}>
          <span style={{ color: WLT }}>{money(i.amount)}</span> <span className="hint">· {i.note || 'Income'} · {shortDate(i.date)}</span>
        </Row>
      ))}
      <div className="row" style={{ alignItems: 'flex-end', marginTop: list.length ? 10 : 0 }}>
        <NumField label="Amount" suffix="$" value={amount} onChange={setAmount} />
        <div className="field">
          <label>What</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Tips, refund..." />
        </div>
      </div>
      <button
        className="btn ghost block"
        disabled={!(amount > 0)}
        onClick={() => {
          update((s) => addIncome(s, { date: today, amount, note: note.trim() }))
          setAmount(0)
          setNote('')
        }}
      >
        Add income
      </button>
      <p className="hint" style={{ marginBottom: 0 }}>Paychecks are counted for you. Add tips, side work, gifts or refunds here.</p>
    </Panel>
  )
}

export function BudgetTab() {
  const { state, today, update } = useGame()
  const [month, setMonth] = useState(monthOf(today))
  const checks = paychecksInMonth(state, month)
  const pay = checks.reduce((s, c) => s + c.net, 0)
  const extra = state.money.income.filter((i) => monthOf(i.date) === month).reduce((s, i) => s + i.amount, 0)
  const spent = totalSpent(state.money.expenses, month)
  const unpaidBills = state.money.bills.filter((b) => !(month in b.paid)).reduce((s, b) => s + b.amount, 0)
  const left = pay + extra - spent - unpaidBills
  const expenses = state.money.expenses.filter((e) => monthOf(e.date) === month).sort((a, b) => b.date.localeCompare(a.date))
  const catName = (id: string) => state.money.categories.find((c) => c.id === id)?.name ?? 'Other'

  return (
    <div className="stack">
      <div className="week-nav">
        <button className="chip" onClick={() => setMonth(prevMonth(month))} aria-label="Previous month">
          ←
        </button>
        <span className="mono">{monthName(month).toUpperCase()}</span>
        <button className="chip" onClick={() => setMonth(nextMonth(month))} aria-label="Next month">
          →
        </button>
      </div>

      <Panel hero title="This month">
        <Line label={`Paychecks (${checks.length}, est.)`} value={money(pay)} />
        {extra > 0 && <Line label="Other money in" value={money(extra)} />}
        <Line sub label="Spent so far" value={`-${money(spent)}`} />
        {unpaidBills > 0 && <Line sub label="Bills still to pay" value={`-${money(unpaidBills)}`} />}
        <Line label="Left to spend or save" value={money(left)} strong color={left < 0 ? 'var(--danger)' : WLT} />
      </Panel>

      <Panel title="Log spending">
        <AddExpense />
      </Panel>

      <Limits month={month} />

      <Panel title="Spending" aside={`${expenses.length} ENTRIES`}>
        {expenses.length === 0 ? (
          <p className="hint" style={{ margin: 0 }}>Nothing logged for {monthName(month)} yet.</p>
        ) : (
          expenses.map((e) => (
            <Row key={e.id} action={<button className="chip" onClick={() => update((s) => removeExpense(s, e.id))}>Remove</button>}>
              <b className="mono">{money(e.amount)}</b> <span className="hint">· {e.note || catName(e.categoryId)}</span>
              <div className="hint" style={{ fontSize: '0.78rem' }}>
                {catName(e.categoryId)} · {shortDate(e.date)}
              </div>
            </Row>
          ))
        )}
      </Panel>

      <ExtraIncome month={month} />
    </div>
  )
}

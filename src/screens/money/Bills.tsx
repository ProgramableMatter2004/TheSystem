// Monthly bills and their reminders.
import { useState } from 'react'
import { Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { removeBill, saveBill, toggleBillPaid, MONEY_XP } from '../../state/moneyActions'
import { billStatus, money, monthlyBillsTotal, shortDate } from '../../game/money'
import { dueColor, dueText } from './helpers'
import { NumField, WLT } from './shared'



function BillForm({ initial, onDone }: { initial?: { id: string; name: string; amount: number; dueDay: number }; onDone: () => void }) {
  const { update } = useGame()
  const [name, setName] = useState(initial?.name ?? '')
  const [amount, setAmount] = useState(initial?.amount ?? 0)
  const [dueDay, setDueDay] = useState(initial?.dueDay ?? 1)
  return (
    <div>
      <div className="field">
        <label>Bill</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Phone" />
      </div>
      <div className="row">
        <NumField label="Amount" suffix="$" value={amount} onChange={setAmount} />
        <NumField label="Due day of month" step={1} value={dueDay} placeholder="1" onChange={(n) => setDueDay(Math.min(31, Math.max(1, Math.round(n) || 1)))} />
      </div>
      <div className="row">
        <button className="btn ghost" onClick={onDone}>
          Cancel
        </button>
        <button
          className="btn"
          disabled={!name.trim()}
          onClick={() => {
            update((s) => saveBill(s, { id: initial?.id, name: name.trim(), amount, dueDay }))
            onDone()
          }}
        >
          Save
        </button>
      </div>
    </div>
  )
}

export function BillsTab() {
  const { state, today, update } = useGame()
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const statuses = state.money.bills.map((b) => billStatus(b, today)).sort((a, b) => Number(a.paid) - Number(b.paid) || a.daysLeft - b.daysLeft)
  const paidTotal = statuses.filter((s) => s.paid).reduce((a, s) => a + s.bill.amount, 0)

  return (
    <div className="stack">
      <Panel hero title="Bills this month" aside={`${statuses.filter((s) => s.paid).length} / ${statuses.length} PAID`}>
        <div className="big-money" style={{ color: WLT }}>
          {money(monthlyBillsTotal(state.money.bills))}
        </div>
        <p className="hint" style={{ marginTop: 2, marginBottom: 0 }}>
          {money(paidTotal)} paid. Tap a bill to mark it paid: it's logged as spending and pays +{MONEY_XP.billOnTime} WLT when on time.
        </p>
      </Panel>

      <Panel title="Your bills">
        {statuses.length === 0 && editing !== 'new' && <p className="hint" style={{ marginTop: 0 }}>No bills yet. Add rent, phone, insurance, subscriptions...</p>}
        <div className="quest-list">
          {statuses.map((s) =>
            editing === s.bill.id ? (
              <BillForm key={s.bill.id} initial={s.bill} onDone={() => setEditing(null)} />
            ) : (
              <div key={s.bill.id} className={`quest ${s.paid ? 'done' : ''}`} style={{ cursor: 'default' }}>
                <button className="quest-box" style={{ background: s.paid ? undefined : 'none', cursor: 'pointer' }} onClick={() => update((st) => toggleBillPaid(st, today, s.bill.id))} aria-label={s.paid ? `Mark ${s.bill.name} unpaid` : `Mark ${s.bill.name} paid`} aria-pressed={s.paid}>
                  {s.paid && (
                    <svg viewBox="0 0 16 16">
                      <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.2" />
                    </svg>
                  )}
                </button>
                <span className="quest-body" onClick={() => update((st) => toggleBillPaid(st, today, s.bill.id))} style={{ cursor: 'pointer' }}>
                  <span className="quest-title" style={s.paid ? undefined : { color: 'var(--text-strong)' }}>
                    {s.bill.name}
                  </span>
                  <span className="hint" style={{ color: dueColor(s) }}>
                    {dueText(s)} · {shortDate(s.due)}
                  </span>
                </span>
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                  <span className="mono" style={{ fontSize: '0.85rem' }}>
                    {money(s.bill.amount)}
                  </span>
                  <button className="link-btn" style={{ padding: 0 }} onClick={() => setEditing(s.bill.id)}>
                    EDIT
                  </button>
                </span>
              </div>
            ),
          )}
        </div>
        {editing === 'new' ? (
          <div style={{ marginTop: 12 }}>
            <BillForm onDone={() => setEditing(null)} />
          </div>
        ) : (
          <button className="btn ghost block" style={{ marginTop: 12 }} onClick={() => setEditing('new')}>
            Add a bill
          </button>
        )}
        {editing && editing !== 'new' && (
          <button
            className="btn danger block"
            style={{ marginTop: 10 }}
            onClick={() => {
              update((s) => removeBill(s, editing))
              setEditing(null)
            }}
          >
            Delete this bill
          </button>
        )}
      </Panel>
      <p className="hint">Reminders show on STATUS and here when a bill is 3 days out or overdue. Phone notifications need the App Store version.</p>
    </div>
  )
}

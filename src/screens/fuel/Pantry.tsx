// The pantry: ingredients on hand, their prices and macros, restocking, and leftovers.
import { useState } from 'react'
import { Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { buyIngredient, groceriesSpent, removeIngredient, removeLeftover, saveIngredient, setLeftoverDays, setStock } from '../../state/foodActions'
import { expiringSoon, expiryText, qtyText } from '../../game/food'
import { daysBetween, monthOf } from '../../game/dates'
import { money, shortDate } from '../../game/money'
import type { Ingredient } from '../../game/types'
import { DateField, Line, NumField } from '../money/shared'
import { Mini, WLT } from '../body/shared'

type Draft = Omit<Ingredient, 'id'> & { id?: string }
const BLANK: Draft = { name: '', unit: 'each', price: 0, stock: 0, expires: '', calories: 0, protein: 0, carbs: 0, fat: 0 }
const UNITS = ['each', 'slice', 'cup', 'tbsp', 'oz', '100 g', 'lb', 'can']

/** Add or edit an ingredient. Also used inside the recipe editor. */
export function IngredientForm({ initial, onDone }: { initial?: Ingredient; onDone: (id?: string) => void }) {
  const { update } = useGame()
  const [d, setD] = useState<Draft>(initial ?? BLANK)
  const [packQty, setPackQty] = useState(0)
  const [packPrice, setPackPrice] = useState(0)
  const set = (patch: Partial<Draft>) => setD({ ...d, ...patch })
  return (
    <div className="search-box">
      <div className="row">
        <div className="field" style={{ flex: 2 }}>
          <label>Ingredient</label>
          <input value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Eggs" />
        </div>
        <div className="field">
          <label>Unit</label>
          <input list="unit-list" value={d.unit} onChange={(e) => set({ unit: e.target.value })} />
          <datalist id="unit-list">
            {UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </div>
      </div>
      <p className="hint" style={{ marginTop: -6 }}>Pick one unit and count everything in it (recipes too). For eggs, "each". For rice, "cup".</p>
      <div className="row">
        <NumField label={`On hand (${d.unit || 'units'})`} value={d.stock} onChange={(stock) => set({ stock })} />
        <NumField label={`Price per ${d.unit || 'unit'}`} suffix="$" value={d.price} onChange={(price) => set({ price })} />
      </div>
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <NumField label="Or: pack size" value={packQty} onChange={setPackQty} />
        <NumField label="Pack price" suffix="$" value={packPrice} onChange={(n) => { setPackPrice(n); if (packQty > 0) set({ price: n / packQty }) }} />
      </div>
      <div className="mini-label">Per 1 {d.unit || 'unit'}: kcal · protein · carbs · fat</div>
      <div className="macro-inputs" style={{ marginBottom: 12 }}>
        <Mini label="kcal" value={d.calories} onChange={(n) => set({ calories: n })} />
        <Mini label="P g" step={0.1} value={d.protein} onChange={(n) => set({ protein: n })} />
        <Mini label="C g" step={0.1} value={d.carbs} onChange={(n) => set({ carbs: n })} />
        <Mini label="F g" step={0.1} value={d.fat} onChange={(n) => set({ fat: n })} />
      </div>
      <DateField label="Use by (optional)" value={d.expires} onChange={(expires) => set({ expires })} />
      <div className="row">
        <button className="btn ghost" onClick={() => onDone()}>
          Cancel
        </button>
        <button
          className="btn"
          disabled={!d.name.trim() || !d.unit.trim()}
          onClick={() => {
            const id = d.id ?? `ing-${Date.now().toString(36)}`
            update((s) => saveIngredient(s, { ...d, id }))
            onDone(id)
          }}
        >
          Save
        </button>
      </div>
    </div>
  )
}

function BuyForm({ ing, onDone }: { ing: Ingredient; onDone: () => void }) {
  const { today, update } = useGame()
  const [qty, setQty] = useState(0)
  const [total, setTotal] = useState(0)
  const [expires, setExpires] = useState('')
  const [toBudget, setToBudget] = useState(true)
  return (
    <div className="search-box">
      <div className="row">
        <NumField label={`Bought (${ing.unit})`} value={qty} onChange={setQty} />
        <NumField label="Paid" suffix="$" value={total} onChange={setTotal} />
      </div>
      <DateField label="Use by (optional)" value={expires} onChange={setExpires} />
      {total > 0 && (
        <label className="check">
          <input type="checkbox" checked={toBudget} onChange={(e) => setToBudget(e.target.checked)} /> Log {money(total)} as Groceries in the budget
        </label>
      )}
      {qty > 0 && total > 0 && <p className="hint" style={{ marginTop: 0 }}>New price: {money(total / qty)} per {ing.unit}. Every recipe using it updates.</p>}
      <div className="row">
        <button className="btn ghost" onClick={onDone}>
          Cancel
        </button>
        <button
          className="btn"
          disabled={!(qty > 0)}
          onClick={() => {
            update((s) => buyIngredient(s, today, ing.id, { qty, total, expires, toBudget }))
            onDone()
          }}
        >
          Add to pantry
        </button>
      </div>
    </div>
  )
}

function IngredientRow({ ing }: { ing: Ingredient }) {
  const { today, update } = useGame()
  const [mode, setMode] = useState<'view' | 'buy' | 'edit'>('view')
  if (mode === 'edit')
    return (
      <div style={{ padding: '8px 0' }}>
        <IngredientForm initial={ing} onDone={() => setMode('view')} />
        <button className="btn danger block" style={{ marginTop: 8 }} onClick={() => update((s) => removeIngredient(s, ing.id))}>
          Delete {ing.name}
        </button>
      </div>
    )
  const left = ing.expires && ing.stock > 0 ? daysBetween(today, ing.expires) : null
  return (
    <div style={{ borderBottom: '1px solid var(--line)', padding: '8px 0' }}>
      <div className="money-row" style={{ border: 0, padding: 0 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: ing.stock > 0 ? 'var(--text-strong)' : 'var(--text-faint)' }}>{ing.name}</div>
          <span className="hint">
            {money(ing.price)}/{ing.unit} · {ing.calories} kcal
            {left !== null && <span style={{ color: left <= 2 ? (left < 0 ? 'var(--danger)' : 'var(--gold)') : undefined }}> · {expiryText(left)}</span>}
          </span>
        </div>
        <div className="stock">
          <button className="chip" aria-label="One less" onClick={() => update((s) => setStock(s, ing.id, ing.stock - 1))}>
            −
          </button>
          <span className="mono">
            {qtyText(ing.stock)} <span className="hint">{ing.unit}</span>
          </span>
          <button className="chip" aria-label="One more" onClick={() => update((s) => setStock(s, ing.id, ing.stock + 1))}>
            +
          </button>
        </div>
      </div>
      {mode === 'buy' ? (
        <BuyForm ing={ing} onDone={() => setMode('view')} />
      ) : (
        <div style={{ display: 'flex', gap: 14 }}>
          <button className="link-btn" style={{ padding: '6px 0 0' }} onClick={() => setMode('buy')}>
            BOUGHT MORE
          </button>
          <button className="link-btn" style={{ padding: '6px 0 0' }} onClick={() => setMode('edit')}>
            EDIT
          </button>
        </div>
      )}
    </div>
  )
}

export function PantryTab() {
  const { state, today, update } = useGame()
  const [adding, setAdding] = useState(false)
  const [filter, setFilter] = useState<'stock' | 'all'>('stock')
  const food = state.food
  const expiring = expiringSoon(food, today)
  const list = [...food.ingredients].filter((i) => filter === 'all' || i.stock > 0).sort((a, b) => a.name.localeCompare(b.name))
  const groceries = groceriesSpent(state, monthOf(today))

  return (
    <div className="stack">
      {expiring.length > 0 && (
        <Panel title="Expiring soon" className="notice-panel">
          {expiring.map((x) => (
            <Line key={x.id} label={x.name} value={`${expiryText(x.daysLeft)} · ${shortDate(x.expires)}`} color={x.daysLeft < 0 ? 'var(--danger)' : 'var(--gold)'} />
          ))}
          <p className="hint" style={{ marginBottom: 0 }}>Check Recipes for something that uses them.</p>
        </Panel>
      )}

      <Panel title="Pantry" aside={`${food.ingredients.filter((i) => i.stock > 0).length} ON HAND`}>
        <div className="chips" style={{ marginBottom: 6 }}>
          <button className={`chip ${filter === 'stock' ? 'on' : ''}`} onClick={() => setFilter('stock')}>
            On hand
          </button>
          <button className={`chip ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>
            All ingredients
          </button>
        </div>
        {list.length === 0 && !adding && <p className="hint">{food.ingredients.length ? 'Nothing on hand. Switch to All to restock.' : 'Add what\'s in your kitchen. Prices and macros you enter here power recipe costs and macros.'}</p>}
        {list.map((i) => (
          <IngredientRow key={i.id} ing={i} />
        ))}
        {adding ? (
          <div style={{ marginTop: 12 }}>
            <IngredientForm onDone={() => setAdding(false)} />
          </div>
        ) : (
          <button className="btn ghost block" style={{ marginTop: 12 }} onClick={() => setAdding(true)}>
            Add an ingredient
          </button>
        )}
      </Panel>

      <Panel title="Leftovers" aside={`KEEP ${food.leftoverDays} DAYS`}>
        {food.leftovers.length === 0 && <p className="hint" style={{ marginTop: 0 }}>Cook a recipe and eat less than the whole batch: the rest shows up here.</p>}
        {food.leftovers.map((l) => (
          <div key={l.id} className="money-row">
            <div style={{ flex: 1 }}>
              <div>{l.name}</div>
              <span className="hint">
                {l.servings} serving{l.servings === 1 ? '' : 's'} · cooked {shortDate(l.cooked)} · {expiryText(daysBetween(today, l.expires))}
              </span>
            </div>
            <button className="chip" aria-label={`Throw out ${l.name}`} onClick={() => update((s) => removeLeftover(s, l.id))}>
              ✕
            </button>
          </div>
        ))}
        <NumField label="Leftovers keep for" suffix="days" step={1} value={food.leftoverDays} onChange={(n) => update((s) => setLeftoverDays(s, n))} />
      </Panel>

      <Panel title="Groceries" aside="FROM MONEY">
        <Line label="This month" value={money(groceries.now)} color={WLT} />
        <Line label="Last month" value={money(groceries.before)} />
        <p className="hint" style={{ marginBottom: 0 }}>Restocks you log here land in the Groceries budget category.</p>
      </Panel>
    </div>
  )
}

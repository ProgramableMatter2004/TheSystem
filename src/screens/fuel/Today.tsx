// Today's food: totals vs macro targets, quick logging, saved foods, leftovers and the food search.
import { useState } from 'react'
import { Bar, Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { eatLeftover, FOOD_DAILY_XP, foodXpOn, itemsFromSlot, logFood, logMeal, logSaved, removeFood, removeMeal, removeSaved, saveFood, saveMeal } from '../../state/foodActions'
import { searchFoods, type FoodHit } from '../../state/foodSearch'
import { MEALS, costPerMeal, dayEntries, dayTotals, expiringSoon, expiryText, mealForHour } from '../../game/food'
import { money } from '../../game/money'
import type { FoodSource, Macros, MealSlot } from '../../game/types'
import { Line, NumField } from '../money/shared'
import { Mini, VIT, WLT } from '../body/shared'

const SOURCES: Array<[FoodSource, string]> = [
  ['home', 'Home-made'],
  ['packaged', 'Packaged'],
  ['out', 'Ate out'],
]

function MacroBars() {
  const { state, today } = useGame()
  const t = dayTotals(state.food, today)
  const target = state.profile!.macros
  const rows: Array<[keyof Macros, string, string, string]> = [
    ['protein', 'Protein', 'g', 'var(--stat-str)'],
    ['carbs', 'Carbs', 'g', 'var(--stat-end)'],
    ['fat', 'Fat', 'g', 'var(--gold)'],
  ]
  const over = target.calories > 0 && t.calories > target.calories * 1.1
  return (
    <Panel hero title="Fuel today" aside={`FOOD XP ${foodXpOn(state.food, today)} / ${FOOD_DAILY_XP}`}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
        <div className="big-money" style={{ color: over ? 'var(--danger)' : VIT }}>
          {Math.round(t.calories).toLocaleString()}
        </div>
        <span className="mono hint">/ {target.calories.toLocaleString()} kcal</span>
      </div>
      <Bar value={target.calories ? t.calories / target.calories : 0} color={over ? 'var(--danger)' : VIT} />
      <div className="macro-grid">
        {rows.map(([k, label, unit, color]) => (
          <div key={k}>
            <div className="money-line" style={{ border: 0, padding: '8px 0 4px' }}>
              <span className="hint">{label}</span>
              <span className="mono">
                {Math.round(t[k])}
                <span className="hint">/{target[k]}{unit}</span>
              </span>
            </div>
            <Bar value={target[k] ? t[k] / target[k] : 0} color={color} />
          </div>
        ))}
      </div>
      {t.cost > 0 && <p className="hint" style={{ margin: '10px 0 0' }}>Spent on food today: <span style={{ color: WLT }}>{money(t.cost)}</span></p>}
    </Panel>
  )
}

/** Pick a database result: fills the form with its numbers for the amount eaten. */
function Search({ onPick }: { onPick: (name: string, m: Macros) => void }) {
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<FoodHit[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [chosen, setChosen] = useState<FoodHit | null>(null)
  const [grams, setGrams] = useState(100)

  const run = async () => {
    setBusy(true)
    setError('')
    setChosen(null)
    try {
      setHits(await searchFoods(q))
    } catch {
      setError('Search needs an internet connection. You can always type the numbers in yourself.')
    }
    setBusy(false)
  }

  if (chosen) {
    const per = (m: Macros, times: number) => ({ calories: m.calories * times, protein: m.protein * times, carbs: m.carbs * times, fat: m.fat * times })
    return (
      <div className="search-box">
        <div style={{ fontWeight: 600 }}>{chosen.name}</div>
        <span className="hint">{chosen.brand}</span>
        <div className="row" style={{ marginTop: 10 }}>
          {chosen.perServing && (
            <button className="btn" onClick={() => onPick(chosen.name, chosen.perServing!)}>
              1 serving{chosen.servingText ? ` (${chosen.servingText})` : ''}
            </button>
          )}
        </div>
        <div className="row" style={{ alignItems: 'flex-end', marginTop: 10 }}>
          <NumField label="Or grams eaten" step={1} value={grams} onChange={setGrams} />
          <button className="btn ghost" style={{ marginBottom: 14 }} disabled={!(grams > 0)} onClick={() => onPick(chosen.name, per(chosen.per100g, grams / 100))}>
            Use {grams} g
          </button>
        </div>
        <button className="link-btn" onClick={() => setChosen(null)}>
          ← BACK TO RESULTS
        </button>
      </div>
    )
  }

  return (
    <div className="search-box">
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <div className="field" style={{ flex: 2 }}>
          <label>Search food database</label>
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && q.trim() && run()} placeholder="e.g. chicken sandwich" />
        </div>
        <button className="btn" style={{ marginBottom: 14 }} disabled={!q.trim() || busy} onClick={run}>
          {busy ? '…' : 'Search'}
        </button>
      </div>
      {error && <p className="hint" style={{ color: 'var(--danger)', marginTop: 0 }}>{error}</p>}
      {hits && hits.length === 0 && <p className="hint" style={{ marginTop: 0 }}>Nothing found. Try fewer words, or type the numbers in.</p>}
      {hits?.map((h, i) => (
        <button key={i} className="tap-panel money-row" onClick={() => setChosen(h)}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div>{h.name}</div>
            <span className="hint">
              {h.brand ? `${h.brand} · ` : ''}
              {h.per100g.calories} kcal / 100 g
            </span>
          </div>
        </button>
      ))}
      <p className="hint" style={{ marginBottom: 0 }}>From Open Food Facts, a free open database. Only your search words are sent. Restaurant items are hit or miss: the restaurant's own nutrition page is the most accurate.</p>
    </div>
  )
}

function LogFood({ meal, setMeal }: { meal: MealSlot; setMeal: (m: MealSlot) => void }) {
  const { today, update } = useGame()
  const blank = { calories: 0, protein: 0, carbs: 0, fat: 0 }
  const [name, setName] = useState('')
  const [m, setM] = useState<Macros>(blank)
  const [servings, setServings] = useState(1)
  const [cost, setCost] = useState(0)
  const [source, setSource] = useState<FoodSource>('home')
  const [toBudget, setToBudget] = useState(true)
  const [keep, setKeep] = useState(false)
  const [searching, setSearching] = useState(false)

  const save = () => {
    update((s) => {
      let next = logFood(
        s,
        today,
        { date: today, meal, name, servings, source, cost, calories: m.calories * servings, protein: m.protein * servings, carbs: m.carbs * servings, fat: m.fat * servings },
        source === 'out' && toBudget,
      )
      if (keep) next = saveFood(next, { name, source, cost: servings ? cost / servings : cost, ...m })
      return next
    })
    setName('')
    setM(blank)
    setServings(1)
    setCost(0)
    setKeep(false)
  }

  return (
    <Panel title="Log food">
      <div className="chips" style={{ marginBottom: 12 }}>
        {MEALS.map(([id, label]) => (
          <button key={id} className={`chip ${meal === id ? 'on' : ''}`} onClick={() => setMeal(id)}>
            {label}
          </button>
        ))}
      </div>
      {searching ? (
        <Search
          onPick={(n, macros) => {
            setName(n)
            setM({ calories: Math.round(macros.calories), protein: Math.round(macros.protein), carbs: Math.round(macros.carbs), fat: Math.round(macros.fat) })
            setSearching(false)
          }}
        />
      ) : (
        <button className="link-btn" style={{ marginTop: -4, marginBottom: 8 }} onClick={() => setSearching(true)}>
          SEARCH THE FOOD DATABASE →
        </button>
      )}
      <div className="field">
        <label>Food</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Chicken and rice" />
      </div>
      <div className="mini-label">Per serving: kcal · protein · carbs · fat</div>
      <div className="macro-inputs">
        <Mini label="kcal" value={m.calories} onChange={(n) => setM({ ...m, calories: n })} />
        <Mini label="P g" value={m.protein} onChange={(n) => setM({ ...m, protein: n })} />
        <Mini label="C g" value={m.carbs} onChange={(n) => setM({ ...m, carbs: n })} />
        <Mini label="F g" value={m.fat} onChange={(n) => setM({ ...m, fat: n })} />
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <NumField label="Servings" step={0.25} value={servings} placeholder="1" onChange={setServings} />
        <NumField label="Cost (total)" suffix="$" value={cost} onChange={setCost} />
      </div>
      <div className="chips" style={{ marginBottom: 10 }}>
        {SOURCES.map(([id, label]) => (
          <button key={id} className={`chip ${source === id ? 'on' : ''}`} onClick={() => setSource(id)}>
            {label}
          </button>
        ))}
      </div>
      {source === 'out' && cost > 0 && (
        <label className="check">
          <input type="checkbox" checked={toBudget} onChange={(e) => setToBudget(e.target.checked)} /> Add {money(cost)} to Eating out in the budget
        </label>
      )}
      <label className="check">
        <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} /> Save for one-tap logging
      </label>
      <button className="btn block" disabled={!name.trim() || !(servings > 0)} onClick={save}>
        Log it
      </button>
    </Panel>
  )
}

/** Saved meals: several foods logged with one tap. */
function MyMeals({ meal }: { meal: MealSlot }) {
  const { state, today, update } = useGame()
  const [edit, setEdit] = useState(false)
  const meals = state.food.meals ?? []
  if (!meals.length) return null
  return (
    <Panel
      title="My meals"
      aside={
        <button className="link-btn" style={{ padding: 0 }} onClick={() => setEdit(!edit)}>
          {edit ? 'DONE' : 'EDIT'}
        </button>
      }
    >
      {meals.map((m) => {
        const kcal = m.items.reduce((t, i) => t + i.calories, 0)
        const protein = m.items.reduce((t, i) => t + i.protein, 0)
        const cost = m.items.reduce((t, i) => t + i.cost, 0)
        return (
          <div key={m.id} className="money-row">
            <div style={{ flex: 1, minWidth: 0 }}>
              <div>{m.name}</div>
              <span className="hint">
                {m.items.map((i) => i.name).join(', ')} · {Math.round(kcal)} kcal · P {Math.round(protein)}
                {cost > 0 ? ` · ${money(cost)}` : ''}
              </span>
            </div>
            {edit ? (
              <button className="chip" aria-label={`Delete ${m.name}`} onClick={() => update((s) => removeMeal(s, m.id))}>
                ✕
              </button>
            ) : (
              <button className="btn" style={{ flex: 'none', padding: '8px 12px' }} onClick={() => update((s) => logMeal(s, today, m.id, meal))}>
                + Log
              </button>
            )}
          </div>
        )
      })}
      <p className="hint" style={{ marginBottom: 0 }}>Logs every food in the meal to {MEALS.find(([id]) => id === meal)![1].toLowerCase()}.</p>
    </Panel>
  )
}

/** "Save as meal" under a meal slot in Eaten today. */
function SaveAsMeal({ slot, label }: { slot: MealSlot; label: string }) {
  const { today, update } = useGame()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(`My ${label.toLowerCase()}`)
  const [saved, setSaved] = useState(false)
  if (saved) return <p className="hint" style={{ margin: '4px 0 0' }}>Saved to My meals.</p>
  if (!open)
    return (
      <button className="link-btn" style={{ padding: '4px 0 0' }} onClick={() => setOpen(true)}>
        SAVE {label.toUpperCase()} AS A MEAL →
      </button>
    )
  return (
    <div className="row" style={{ alignItems: 'flex-end', marginTop: 6 }}>
      <div className="field" style={{ flex: 2, marginBottom: 0 }}>
        <label>Meal name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <button
        className="btn"
        disabled={!name.trim()}
        onClick={() => {
          update((s) => saveMeal(s, name, itemsFromSlot(s.food, today, slot)))
          setSaved(true)
        }}
      >
        Save
      </button>
    </div>
  )
}

export function TodayTab() {
  const { state, today, update } = useGame()
  const [meal, setMeal] = useState<MealSlot>(mealForHour(new Date().getHours()))
  const [editSaved, setEditSaved] = useState(false)
  const entries = dayEntries(state.food, today)
  const expiring = expiringSoon(state.food, today, 2)
  const week = costPerMeal(state.food, today)
  const leftovers = state.food.leftovers.filter((l) => l.servings > 0)

  return (
    <div className="stack">
      <MacroBars />

      {expiring.length > 0 && (
        <Panel title="Use it up" className="notice-panel">
          {expiring.map((x) => (
            <Line key={x.id} label={x.name} value={expiryText(x.daysLeft)} color={x.daysLeft < 0 ? 'var(--danger)' : 'var(--gold)'} />
          ))}
        </Panel>
      )}

      {leftovers.length > 0 && (
        <Panel title="Leftovers in the fridge">
          {leftovers.map((l) => (
            <div key={l.id} className="money-row">
              <div style={{ flex: 1, minWidth: 0 }}>
                <div>{l.name}</div>
                <span className="hint">
                  {l.servings} left · {l.calories} kcal · {l.protein} g protein · {money(l.cost)} each
                </span>
              </div>
              <button className="btn" style={{ flex: 'none', padding: '8px 12px' }} onClick={() => update((s) => eatLeftover(s, today, l.id, meal))}>
                Eat 1
              </button>
            </div>
          ))}
        </Panel>
      )}

      <MyMeals meal={meal} />

      {state.food.saved.length > 0 && (
        <Panel
          title="One-tap foods"
          aside={
            <button className="link-btn" style={{ padding: 0 }} onClick={() => setEditSaved(!editSaved)}>
              {editSaved ? 'DONE' : 'EDIT'}
            </button>
          }
        >
          <div className="chips">
            {state.food.saved.map((f) => (
              <button key={f.id} className="chip" onClick={() => update((s) => (editSaved ? removeSaved(s, f.id) : logSaved(s, today, f.id, meal)))}>
                {editSaved ? '✕ ' : '+ '}
                {f.name} <span className="hint">{f.calories}</span>
              </button>
            ))}
          </div>
          <p className="hint" style={{ marginBottom: 0 }}>Logs 1 serving to {MEALS.find(([id]) => id === meal)![1].toLowerCase()}.</p>
        </Panel>
      )}

      <LogFood meal={meal} setMeal={setMeal} />

      <Panel title="Eaten today" aside={`${entries.length} ITEMS`}>
        {entries.length === 0 && <p className="hint" style={{ margin: 0 }}>Nothing logged yet.</p>}
        {MEALS.map(([id, label]) => {
          const list = entries.filter((e) => e.meal === id)
          if (!list.length) return null
          return (
            <div key={id} style={{ marginBottom: 8 }}>
              <div className="label mono" style={{ fontSize: '0.66rem', marginTop: 6 }}>
                {label.toUpperCase()}
              </div>
              {list.map((e) => (
                <div key={e.id} className="money-row">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div>
                      {e.name}
                      {e.servings !== 1 ? ` ×${e.servings}` : ''}
                    </div>
                    <span className="hint">
                      {e.calories} kcal · P {e.protein} · C {e.carbs} · F {e.fat}
                      {e.cost > 0 ? ` · ${money(e.cost)}` : ''}
                    </span>
                  </div>
                  <button className="chip" aria-label={`Delete ${e.name}`} onClick={() => update((s) => removeFood(s, e.id))}>
                    ✕
                  </button>
                </div>
              ))}
              {list.length > 1 && <SaveAsMeal key={list.map((e) => e.id).join()} slot={id} label={label} />}
            </div>
          )
        })}
      </Panel>

      <Panel title="Cost per meal" aside="LAST 7 DAYS">
        <Line strong label="Average" value={week.meals ? money(week.average) : '-'} color={WLT} />
        <Line label="Meals with a cost" value={`${week.meals} · ${money(week.total)} total`} />
        <p className="hint" style={{ marginBottom: 0 }}>Cooked recipes cost what their ingredients cost. Enter a price when you eat out to compare.</p>
      </Panel>
    </div>
  )
}

// Recipes: "what can I make" from the pantry, cost and macros per serving, cooking and one-tap logging.
import { useState } from 'react'
import { Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { cookRecipe, FOOD_XP, removeRecipe, saveRecipe } from '../../state/foodActions'
import { canMake, mealForHour, MEALS, missingFor, qtyText, recipeInfo, roundMacros } from '../../game/food'
import { money } from '../../game/money'
import type { MealSlot, Recipe, RecipeItem } from '../../game/types'
import { Line, NumField } from '../money/shared'
import { Mini, VIT, WLT } from '../body/shared'
import { IngredientForm } from './Pantry'

const PRICE_FILTERS: Array<[number, string]> = [
  [0, 'Any price'],
  [2, 'Under $2'],
  [4, 'Under $4'],
  [6, 'Under $6'],
]

function RecipeEditor({ initial, onDone }: { initial?: Recipe; onDone: () => void }) {
  const { state, update } = useGame()
  const [name, setName] = useState(initial?.name ?? '')
  const [servings, setServings] = useState(initial?.servings ?? 2)
  const [items, setItems] = useState<RecipeItem[]>(initial?.items ?? [])
  const [steps, setSteps] = useState(initial?.steps ?? '')
  const [newIng, setNewIng] = useState(false)
  const ingredients = [...state.food.ingredients].sort((a, b) => a.name.localeCompare(b.name))
  const unused = ingredients.filter((i) => !items.some((x) => x.ingredientId === i.id))
  const preview = recipeInfo(state.food, { id: '', name, servings, items, steps })
  const ps = roundMacros(preview.perServing.macros)

  return (
    <Panel hero title={initial ? 'Edit recipe' : 'New recipe'}>
      <div className="row">
        <div className="field" style={{ flex: 2 }}>
          <label>Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Chicken burrito bowl" />
        </div>
        <NumField label="Servings" step={1} value={servings} placeholder="1" onChange={setServings} />
      </div>
      <div className="mini-label">Ingredients (amount for the whole batch)</div>
      {items.map((it, i) => {
        const ing = state.food.ingredients.find((x) => x.id === it.ingredientId)
        return (
          <div key={it.ingredientId} className="money-row">
            <span style={{ flex: 1, minWidth: 0 }}>{ing?.name ?? 'Deleted ingredient'}</span>
            <Mini label="qty" step={0.25} width={70} value={it.qty} onChange={(n) => setItems(items.map((x, j) => (j === i ? { ...x, qty: n } : x)))} />
            <span className="hint" style={{ width: 56 }}>{ing?.unit}</span>
            <button className="chip" aria-label="Remove ingredient" onClick={() => setItems(items.filter((_, j) => j !== i))}>
              ✕
            </button>
          </div>
        )
      })}
      {unused.length > 0 && (
        <div className="field" style={{ marginTop: 10 }}>
          <select
            value=""
            onChange={(e) => e.target.value && setItems([...items, { ingredientId: e.target.value, qty: 1 }])}
            aria-label="Add an ingredient"
          >
            <option value="">+ Add from pantry…</option>
            {unused.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name} ({i.unit})
              </option>
            ))}
          </select>
        </div>
      )}
      {newIng ? (
        <IngredientForm
          onDone={(id) => {
            if (id) setItems((list) => [...list, { ingredientId: id, qty: 1 }])
            setNewIng(false)
          }}
        />
      ) : (
        <button className="link-btn" style={{ marginBottom: 10 }} onClick={() => setNewIng(true)}>
          + NEW INGREDIENT
        </button>
      )}
      <div className="field">
        <label>Steps (optional)</label>
        <textarea rows={3} value={steps} onChange={(e) => setSteps(e.target.value)} />
      </div>
      <Line label="Per serving" value={`${money(preview.perServing.cost)} · ${ps.calories} kcal · ${ps.protein} g P`} color={WLT} />
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn ghost" onClick={onDone}>
          Cancel
        </button>
        <button
          className="btn"
          disabled={!name.trim()}
          onClick={() => {
            update((s) => saveRecipe(s, { id: initial?.id, name, servings, items, steps }))
            onDone()
          }}
        >
          Save recipe
        </button>
      </div>
      {initial && (
        <button
          className="btn danger block"
          style={{ marginTop: 10 }}
          onClick={() => {
            update((s) => removeRecipe(s, initial.id))
            onDone()
          }}
        >
          Delete recipe
        </button>
      )}
    </Panel>
  )
}

function RecipeCard({ r, onEdit }: { r: Recipe; onEdit: () => void }) {
  const { state, today, update } = useGame()
  const [cooking, setCooking] = useState(false)
  const [eatNow, setEatNow] = useState(1)
  const [meal, setMeal] = useState<MealSlot>(mealForHour(new Date().getHours()))
  const [open, setOpen] = useState(false)
  const info = recipeInfo(state.food, r)
  const ps = roundMacros(info.perServing.macros)
  const missing = missingFor(state.food, r)
  const ready = missing.length === 0 && r.items.length > 0

  return (
    <div className="recipe">
      <button className="tap-panel" onClick={() => setOpen(!open)}>
        <div className="money-line" style={{ border: 0, padding: 0 }}>
          <span style={{ fontWeight: 600, color: 'var(--text-strong)' }}>{r.name}</span>
          <span className="mono" style={{ color: WLT }}>
            {money(info.perServing.cost)}
            <span className="hint">/serving</span>
          </span>
        </div>
        <span className="hint">
          {r.servings} servings · {ps.calories} kcal · P {ps.protein} · C {ps.carbs} · F {ps.fat}
        </span>
        <div className="hint" style={{ color: ready ? 'var(--ok)' : 'var(--text-faint)', marginTop: 2 }}>
          {ready ? 'Everything on hand' : `Missing: ${missing.map((m) => `${m.name}${m.unit ? ` (${qtyText(m.need - m.have)} ${m.unit})` : ''}`).join(', ')}`}
        </div>
      </button>
      {open && (
        <div style={{ marginTop: 8 }}>
          {r.items.map((it) => {
            const ing = state.food.ingredients.find((x) => x.id === it.ingredientId)
            return <Line key={it.ingredientId} sub label={ing?.name ?? 'Deleted ingredient'} value={`${qtyText(it.qty)} ${ing?.unit ?? ''}`} />
          })}
          {r.steps && <p className="hint" style={{ whiteSpace: 'pre-wrap' }}>{r.steps}</p>}
          <Line label="Whole batch" value={`${money(info.cost)} · ${Math.round(info.macros.calories)} kcal`} />
        </div>
      )}
      {cooking ? (
        <div className="search-box" style={{ marginTop: 10 }}>
          <NumField label={`Servings to eat now (of ${r.servings})`} step={1} value={eatNow} placeholder="0" onChange={(n) => setEatNow(Math.min(r.servings, n))} />
          {eatNow > 0 && (
            <div className="chips" style={{ marginBottom: 12 }}>
              {MEALS.map(([id, label]) => (
                <button key={id} className={`chip ${meal === id ? 'on' : ''}`} onClick={() => setMeal(id)}>
                  {label}
                </button>
              ))}
            </div>
          )}
          <p className="hint" style={{ marginTop: 0 }}>
            {r.servings - eatNow > 0 ? `${r.servings - eatNow} servings go to leftovers.` : 'No leftovers.'} Ingredients come out of the pantry. +{FOOD_XP.cook} WLT for cooking at home.
          </p>
          <div className="row">
            <button className="btn ghost" onClick={() => setCooking(false)}>
              Cancel
            </button>
            <button
              className="btn"
              onClick={() => {
                update((s) => cookRecipe(s, today, r.id, { eatNow, meal, force: !ready }))
                setCooking(false)
              }}
            >
              {ready ? 'Cooked it' : 'Cook anyway'}
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 14 }}>
          <button className="link-btn" style={{ padding: '8px 0 0' }} onClick={() => setCooking(true)}>
            COOK
          </button>
          <button className="link-btn" style={{ padding: '8px 0 0' }} onClick={onEdit}>
            EDIT
          </button>
        </div>
      )}
    </div>
  )
}

export function RecipesTab() {
  const { state } = useGame()
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [maxCost, setMaxCost] = useState(0)
  const food = state.food
  const makeable = canMake(food)
  const costOf = (r: Recipe) => recipeInfo(food, r).perServing.cost
  const list = food.recipes.filter((r) => !maxCost || costOf(r) <= maxCost).sort((a, b) => costOf(a) - costOf(b))

  if (editing) return <RecipeEditor initial={food.recipes.find((r) => r.id === editing)} onDone={() => setEditing(null)} />

  return (
    <div className="stack">
      <Panel hero title="What can I make?" aside={`${makeable.length} READY`}>
        {makeable.length === 0 ? (
          <p className="hint" style={{ margin: 0 }}>
            {food.recipes.length ? 'No recipe has every ingredient on hand right now. Check what each one is missing below.' : 'Add ingredients in Pantry, then recipes here. The System will tell you what you can cook with exactly what you have.'}
          </p>
        ) : (
          makeable.map((r) => {
            const info = recipeInfo(food, r)
            return <Line key={r.id} label={r.name} value={`${money(info.perServing.cost)} · ${Math.round(info.perServing.macros.protein)} g P`} color={VIT} />
          })
        )}
      </Panel>

      <Panel title="Recipes" aside={`${food.recipes.length}`}>
        {food.recipes.length > 1 && (
          <div className="chips" style={{ marginBottom: 10 }}>
            {PRICE_FILTERS.map(([v, label]) => (
              <button key={v} className={`chip ${maxCost === v ? 'on' : ''}`} onClick={() => setMaxCost(v)}>
                {label}
              </button>
            ))}
          </div>
        )}
        <div className="stack" style={{ gap: 10 }}>
          {list.map((r) => (
            <RecipeCard key={r.id} r={r} onEdit={() => setEditing(r.id)} />
          ))}
        </div>
        {food.recipes.length > 0 && list.length === 0 && <p className="hint">No recipes at that price yet.</p>}
        <button className="btn ghost block" style={{ marginTop: 12 }} onClick={() => setEditing('new')}>
          New recipe
        </button>
        <p className="hint" style={{ marginBottom: 0 }}>Sorted cheapest per serving first. Costs use the latest price you paid for each ingredient.</p>
      </Panel>
    </div>
  )
}

// BODY › Fuel: meals and macros, recipes, and the pantry. Feeds VIT (and WLT for cooking at home).
// This used to be its own tab. Now the Body screen shows it as one of its sections, with
// Today / Recipes / Pantry as a smaller second row of buttons underneath.
import { useState } from 'react'
import { TodayTab } from './fuel/Today'
import { RecipesTab } from './fuel/Recipes'
import { PantryTab } from './fuel/Pantry'

type Section = 'today' | 'recipes' | 'pantry'
const SECTIONS: Array<[Section, string]> = [
  ['today', 'Today'],
  ['recipes', 'Recipes'],
  ['pantry', 'Pantry'],
]

export function Fuel() {
  const [section, setSection] = useState<Section>('today')
  const go = (s: Section) => {
    setSection(s)
    window.scrollTo(0, 0)
  }
  return (
    <>
      {/* The second row: a slim segmented switch so it reads as "inside Fuel", not as more Body sections. */}
      <div className="sub-tabs" role="tablist" aria-label="Fuel">
        {SECTIONS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={section === id} className={section === id ? 'on' : ''} onClick={() => go(id)}>
            {label}
          </button>
        ))}
      </div>
      <div key={section} className="stack">
        {section === 'today' && <TodayTab />}
        {section === 'recipes' && <RecipesTab />}
        {section === 'pantry' && <PantryTab />}
      </div>
    </>
  )
}

// The Fuel tab: meals and macros, recipes, and the pantry. Feeds VIT (and WLT for cooking at home).
import { useState } from 'react'
import { TodayTab } from './fuel/Today'
import { RecipesTab } from './fuel/Recipes'
import { PantryTab } from './fuel/Pantry'
import { SectionTabs, XpToast } from './body/shared'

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
    <div className="stack">
      <div className="topline">
        <span>SYSTEM // FUEL</span>
        <span>
          <span style={{ color: 'var(--stat-vit)' }}>VIT</span> <span style={{ color: 'var(--stat-wlt)' }}>WLT</span>
        </span>
      </div>
      <SectionTabs sections={SECTIONS} value={section} onChange={go} />
      <div key={section} className="stack">
        {section === 'today' && <TodayTab />}
        {section === 'recipes' && <RecipesTab />}
        {section === 'pantry' && <PantryTab />}
      </div>
      <XpToast />
    </div>
  )
}

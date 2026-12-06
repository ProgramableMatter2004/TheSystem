// The Body tab: training, fuel (food), sleep and body stats. Feeds STR, END and VIT (and WLT for cooking at home).
// Fuel used to be its own tab; it lives here now so the bottom bar can stay at five tabs.
import { useState } from 'react'
import { useGame } from '../state/GameContext'
import { TrainTab } from './body/Train'
import { PhysiqueTab } from './body/Physique'
import { SleepTab } from './body/Sleep'
import { Fuel } from './Fuel'
import { SectionTabs, XpToast } from './body/shared'

export type BodySection = 'train' | 'fuel' | 'sleep' | 'body'
const SECTIONS: Array<[BodySection, string]> = [
  ['train', 'Training'],
  ['fuel', 'Fuel'],
  ['sleep', 'Sleep'],
  ['body', 'Body stats'],
]

/** `start` picks the section to open on (for example the "Log food" button on STATUS opens Fuel). */
export function Body({ start }: { start?: BodySection | null }) {
  const { state } = useGame()
  // Open on the section asked for; otherwise Sleep while the one-tap sleep timer is running, else Training.
  const [section, setSection] = useState<BodySection>(start ?? (state.body.sleepStarted ? 'sleep' : 'train'))
  const go = (s: BodySection) => {
    setSection(s)
    window.scrollTo(0, 0)
  }
  return (
    <div className="stack">
      <div className="topline">
        <span>SYSTEM // BODY</span>
        <span>
          <span style={{ color: 'var(--stat-str)' }}>STR</span> <span style={{ color: 'var(--stat-end)' }}>END</span> <span style={{ color: 'var(--stat-vit)' }}>VIT</span>
        </span>
      </div>
      <SectionTabs sections={SECTIONS} value={section} onChange={go} />
      <div key={section} className="stack">
        {section === 'train' && <TrainTab />}
        {section === 'fuel' && <Fuel />}
        {section === 'sleep' && <SleepTab />}
        {section === 'body' && <PhysiqueTab />}
      </div>
      <XpToast />
    </div>
  )
}

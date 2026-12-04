// The Body tab: training, body stats and sleep. Feeds STR, END and VIT.
import { useState } from 'react'
import { useGame } from '../state/GameContext'
import { TrainTab } from './body/Train'
import { PhysiqueTab } from './body/Physique'
import { SleepTab } from './body/Sleep'
import { SectionTabs, XpToast } from './body/shared'

type Section = 'train' | 'body' | 'sleep'
const SECTIONS: Array<[Section, string]> = [
  ['train', 'Training'],
  ['body', 'Body stats'],
  ['sleep', 'Sleep'],
]

export function Body() {
  const { state } = useGame()
  // Open on Sleep while the one-tap sleep timer is running.
  const [section, setSection] = useState<Section>(state.body.sleepStarted ? 'sleep' : 'train')
  const go = (s: Section) => {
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
        {section === 'body' && <PhysiqueTab />}
        {section === 'sleep' && <SleepTab />}
      </div>
      <XpToast />
    </div>
  )
}

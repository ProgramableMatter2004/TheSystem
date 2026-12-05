// The app shell: picks Awakening or the main screens, and draws the tab bar.
import { useState } from 'react'
import { GameProvider, useGame } from './state/GameContext'
import { Awakening } from './screens/Awakening'
import { Home } from './screens/Home'
import { Quests, type QuestSection } from './screens/Quests'
import { Stats } from './screens/Stats'
import { Settings } from './screens/Settings'
import { CheckIn } from './screens/CheckIn'
import { QuestAlert } from './screens/QuestAlert'
import { Celebration } from './components/Celebration'
import { Notices } from './components/Notices'
import { IconBody, IconMoney, IconQuests, IconSettings, IconShop, IconStatus } from './components/Icons'
import { Money } from './screens/Money'
import { Shop } from './screens/Shop'
import { Body, type BodySection } from './screens/Body'

// Every screen the app can show. Only five of them get a button in the bottom bar (see TABS).
type Tab = 'home' | 'quests' | 'body' | 'money' | 'stats' | 'shop' | 'settings'

// Places other screens can send you: a screen, or straight to a section inside QUESTS or BODY.
// 'fuel' still works as a shortcut: it opens BODY on its Fuel section.
export type GoTo = Tab | 'adventures' | 'habits' | 'journal' | 'fuel'

// The bottom bar. iPhone apps usually stop at five tabs so the labels stay readable and easy to tap.
//  - FUEL lives inside BODY now (BODY › Fuel), next to training and sleep.
//  - SYSTEM (settings) is the gear button in the top right corner of every screen.
//  - STATS has no tab: tap the stat radar on STATUS.
const TABS: Array<{ id: Tab; label: string; Icon: () => React.JSX.Element }> = [
  { id: 'home', label: 'STATUS', Icon: IconStatus },
  { id: 'quests', label: 'QUESTS', Icon: IconQuests },
  { id: 'body', label: 'BODY', Icon: IconBody },
  { id: 'money', label: 'MONEY', Icon: IconMoney },
  { id: 'shop', label: 'SHOP', Icon: IconShop },
]

function Shell() {
  const { state, today } = useGame()
  const [tab, setTab] = useState<Tab>('home')
  const [questStart, setQuestStart] = useState<QuestSection>('daily') // which QUESTS section opens
  const [bodyStart, setBodyStart] = useState<BodySection | null>(null) // which BODY section opens (null = its usual pick)
  const [beforeSettings, setBeforeSettings] = useState<Tab>('home') // where the gear sends you back to
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false) // the "new daily quest" notice
  const [laterOn, setLaterOn] = useState<string | null>(null) // day the Player tapped "Later"

  if (!state.profile) return <Awakening />

  // Go to a tab, or straight to a section inside one.
  const go = (t: GoTo) => {
    const questSection = t === 'adventures' || t === 'habits' || t === 'journal' ? t : 'daily'
    setQuestStart(questSection)
    setBodyStart(t === 'fuel' ? 'fuel' : null)
    if (questSection !== 'daily') setTab('quests')
    else if (t === 'fuel') setTab('body')
    else setTab(t as Tab)
    window.scrollTo(0, 0)
  }
  // The gear: opens SYSTEM, and a second tap takes you back where you were.
  const toggleSettings = () => {
    if (tab === 'settings') return go(beforeSettings)
    setBeforeSettings(tab)
    go('settings')
  }
  const openCheckIn = () => setCheckInOpen(true)
  // Ask for the check-in automatically the first time the app opens each day.
  const needsCheckIn = !state.days[today] && laterOn !== today

  return (
    <>
      <main className="app" key={tab}>
        {tab === 'home' && <Home goTo={go} openCheckIn={openCheckIn} />}
        {tab === 'quests' && <Quests openCheckIn={openCheckIn} start={questStart} />}
        {tab === 'body' && <Body start={bodyStart} />}
        {tab === 'money' && <Money />}
        {tab === 'stats' && <Stats />}
        {tab === 'shop' && <Shop />}
        {tab === 'settings' && <Settings />}
      </main>

      {/* SYSTEM (settings) gear, pinned to the top right corner. */}
      <button className={`gear-btn ${tab === 'settings' ? 'on' : ''}`} onClick={toggleSettings} aria-label="System settings" aria-pressed={tab === 'settings'}>
        <IconSettings />
      </button>

      <nav className="tabbar">
        <div className="tabbar-inner">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} className={`tab ${tab === id ? 'on' : ''}`} onClick={() => go(id)} aria-current={tab === id}>
              <Icon />
              {label}
            </button>
          ))}
        </div>
      </nav>

      {(checkInOpen || (needsCheckIn && tab !== 'settings')) && (
        <CheckIn
          onClose={() => {
            setCheckInOpen(false)
            setLaterOn(today)
          }}
          onDone={() => {
            setCheckInOpen(false)
            setAlertOpen(true)
          }}
        />
      )}
      {alertOpen && <QuestAlert onAccept={() => setAlertOpen(false)} />}
      <Celebration />
      <Notices />
    </>
  )
}

export default function App() {
  return (
    <GameProvider>
      <Shell />
    </GameProvider>
  )
}

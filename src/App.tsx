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
import { IconBody, IconFuel, IconMoney, IconQuests, IconSettings, IconShop, IconStatus } from './components/Icons'
import { Money } from './screens/Money'
import { Shop } from './screens/Shop'
import { Body } from './screens/Body'
import { Fuel } from './screens/Fuel'

type Tab = 'home' | 'quests' | 'body' | 'fuel' | 'money' | 'stats' | 'shop' | 'settings'

const TABS: Array<{ id: Tab; label: string; Icon: () => React.JSX.Element }> = [
  { id: 'home', label: 'STATUS', Icon: IconStatus },
  { id: 'quests', label: 'QUESTS', Icon: IconQuests },
  { id: 'body', label: 'BODY', Icon: IconBody },
  { id: 'fuel', label: 'FUEL', Icon: IconFuel },
  { id: 'money', label: 'MONEY', Icon: IconMoney },
  // STATS has no tab of its own any more (7 tabs is the most that fit): tap the stat radar on STATUS.
  { id: 'shop', label: 'SHOP', Icon: IconShop },
  { id: 'settings', label: 'SYSTEM', Icon: IconSettings },
]

function Shell() {
  const { state, today } = useGame()
  const [tab, setTab] = useState<Tab>('home')
  const [questStart, setQuestStart] = useState<QuestSection>('daily') // which QUESTS section opens
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false) // the "new daily quest" notice
  const [laterOn, setLaterOn] = useState<string | null>(null) // day the Player tapped "Later"

  if (!state.profile) return <Awakening />

  // Go to a tab, or straight to a QUESTS section (habits, journal, adventures).
  const go = (t: Tab | 'adventures' | 'habits' | 'journal') => {
    const section = t === 'adventures' || t === 'habits' || t === 'journal' ? t : 'daily'
    setQuestStart(section)
    setTab(section === 'daily' ? (t as Tab) : 'quests')
    window.scrollTo(0, 0)
  }
  const openCheckIn = () => setCheckInOpen(true)
  // Ask for the check-in automatically the first time the app opens each day.
  const needsCheckIn = !state.days[today] && laterOn !== today

  return (
    <>
      <main className="app" key={tab}>
        {tab === 'home' && <Home goTo={go} openCheckIn={openCheckIn} />}
        {tab === 'quests' && <Quests openCheckIn={openCheckIn} start={questStart} />}
        {tab === 'body' && <Body />}
        {tab === 'fuel' && <Fuel />}
        {tab === 'money' && <Money />}
        {tab === 'stats' && <Stats />}
        {tab === 'shop' && <Shop />}
        {tab === 'settings' && <Settings />}
      </main>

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

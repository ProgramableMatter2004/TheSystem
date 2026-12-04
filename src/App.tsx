// The app shell: picks Awakening or the main screens, and draws the tab bar.
import { useState } from 'react'
import { GameProvider, useGame } from './state/GameContext'
import { Awakening } from './screens/Awakening'
import { Home } from './screens/Home'
import { Quests } from './screens/Quests'
import { Stats } from './screens/Stats'
import { Settings } from './screens/Settings'
import { CheckIn } from './screens/CheckIn'
import { QuestAlert } from './screens/QuestAlert'
import { Celebration } from './components/Celebration'
import { IconMoney, IconQuests, IconSettings, IconShop, IconStats, IconStatus } from './components/Icons'
import { Money } from './screens/Money'
import { Shop } from './screens/Shop'

type Tab = 'home' | 'quests' | 'money' | 'stats' | 'shop' | 'settings'

const TABS: Array<{ id: Tab; label: string; Icon: () => React.JSX.Element }> = [
  { id: 'home', label: 'STATUS', Icon: IconStatus },
  { id: 'quests', label: 'QUESTS', Icon: IconQuests },
  { id: 'money', label: 'MONEY', Icon: IconMoney },
  { id: 'stats', label: 'STATS', Icon: IconStats },
  { id: 'shop', label: 'SHOP', Icon: IconShop },
  { id: 'settings', label: 'SYSTEM', Icon: IconSettings },
]

function Shell() {
  const { state, today } = useGame()
  const [tab, setTab] = useState<Tab>('home')
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false) // the "new daily quest" notice
  const [laterOn, setLaterOn] = useState<string | null>(null) // day the Player tapped "Later"

  if (!state.profile) return <Awakening />

  const go = (t: Tab) => {
    setTab(t)
    window.scrollTo(0, 0)
  }
  const openCheckIn = () => setCheckInOpen(true)
  // Ask for the check-in automatically the first time the app opens each day.
  const needsCheckIn = !state.days[today] && laterOn !== today

  return (
    <>
      <main className="app" key={tab}>
        {tab === 'home' && <Home goTo={go} openCheckIn={openCheckIn} />}
        {tab === 'quests' && <Quests openCheckIn={openCheckIn} />}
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

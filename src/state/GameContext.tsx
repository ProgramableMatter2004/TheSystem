// Makes the game state available to every screen, saves it after each change,
// and notices level-ups and rank-ups so the app can celebrate them.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { GameState, Rank } from '../game/types'
import { loadState, saveState } from './storage'
import { settlePastDays } from '../game/daily'
import { levelFromXp } from '../game/progression'
import { dateKey } from '../game/dates'
import { settleMoneyMonth } from './moneyActions'
import { settleFoodDay } from './foodActions'

/**
 * Everything that happens when a new day starts: quest streaks and penalties,
 * the monthly budget check, and yesterday's calorie check.
 */
const settle = (s: GameState, today: string) => settleFoodDay(settleMoneyMonth(settlePastDays(s, today), today), today)

export type Celebration = { type: 'level'; level: number } | { type: 'rank'; rank: Rank } | { type: 'ascension' }

interface GameContextValue {
  state: GameState
  today: string
  /** Apply one of the functions from actions.ts: update(s => toggleQuest(s, today, id)) */
  update: (change: (s: GameState) => GameState) => void
  replace: (s: GameState) => void
  celebration: Celebration | null
  dismissCelebration: () => void
  /** Try the Ascension theme before earning it (not saved). */
  previewAscension: boolean
  setPreviewAscension: (on: boolean) => void
}

const GameContext = createContext<GameContextValue | null>(null)

export function GameProvider({ children }: { children: ReactNode }) {
  const [today, setToday] = useState(dateKey)
  const [state, setState] = useState<GameState>(() => {
    const loaded = loadState()
    return loaded.profile ? settle(loaded, dateKey()) : loaded
  })
  const [celebration, setCelebration] = useState<Celebration | null>(null)
  const [previewAscension, setPreviewAscension] = useState(false)
  const prev = useRef({ level: levelFromXp(state.totalXp).level, rank: state.rank, ascended: state.ascended })

  // Switch the whole app to violet and black once Ascension is earned (or previewed).
  useEffect(() => {
    const ascension = state.ascended || previewAscension
    document.documentElement.dataset.theme = ascension ? 'ascension' : 'blue'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ascension ? '#030106' : '#020409')
  }, [state.ascended, previewAscension])

  // Save after every change.
  useEffect(() => saveState(state), [state])

  // Celebrate when level or rank goes up. Rank-ups win over level-ups.
  useEffect(() => {
    const level = levelFromXp(state.totalXp).level
    if (state.ascended && !prev.current.ascended) setCelebration({ type: 'ascension' })
    else if (state.rank !== prev.current.rank) setCelebration({ type: 'rank', rank: state.rank })
    else if (level > prev.current.level) setCelebration({ type: 'level', level })
    prev.current = { level, rank: state.rank, ascended: state.ascended }
  }, [state.totalXp, state.rank, state.ascended])

  // When the app comes back after midnight, roll over to the new day.
  useEffect(() => {
    const check = () => {
      const now = dateKey()
      setToday((t) => (t === now ? t : now))
      setState((s) => (s.profile && s.lastSeenDate !== now ? settle(s, now) : s))
    }
    document.addEventListener('visibilitychange', check)
    const timer = window.setInterval(check, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.clearInterval(timer)
    }
  }, [])

  const update = useCallback((change: (s: GameState) => GameState) => setState(change), [])
  const replace = useCallback((s: GameState) => {
    prev.current = { level: levelFromXp(s.totalXp).level, rank: s.rank, ascended: s.ascended }
    setState(s)
  }, [])

  return (
    <GameContext.Provider
      value={{ state, today, update, replace, celebration, dismissCelebration: () => setCelebration(null), previewAscension, setPreviewAscension }}
    >
      {children}
    </GameContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useGame(): GameContextValue {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used inside <GameProvider>')
  return ctx
}

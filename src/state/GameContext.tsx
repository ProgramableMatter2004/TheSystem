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
import { activeTheme, awardUnlocks } from '../game/rewards'
import { checkAdventure, settleAdventure } from '../game/adventure'
import { playLevelSound } from './sound'

/**
 * Everything that happens when a new day starts: quest streaks and penalties,
 * the monthly budget check, and yesterday's calorie check.
 */
const settle = (s: GameState, today: string) =>
  awardUnlocks(settleAdventure(settleFoodDay(settleMoneyMonth(settlePastDays(s, today), today), today), today), today)

/** Theme colors for the phone's status bar. */
const BAR_COLORS: Record<string, string> = {
  blue: '#020409', ascension: '#030106', crimson: '#0a0204', frost: '#030812', shadow: '#000000', verdant: '#020904',
  golden: '#070502', neon: '#0a0212', daybreak: '#eef3f9', starfall: '#02030d', eclipse: '#050200',
}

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

  // Apply the equipped theme and cosmetics to the whole app (theme.css reads these attributes).
  // Ascension turns everything violet once earned, unless the Player picked another theme.
  const theme = previewAscension ? 'ascension' : activeTheme(state)
  const { frame, badge, aura } = state.rewards.equipped
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.frame = frame
    root.dataset.badge = badge
    root.dataset.aura = aura
    root.dataset.rank = state.rank
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLORS[theme] ?? '#020409')
  }, [theme, frame, badge, aura, state.rank])

  // Save after every change.
  useEffect(() => saveState(state), [state])

  // Celebrate when level or rank goes up. Rank-ups win over level-ups.
  useEffect(() => {
    const level = levelFromXp(state.totalXp).level
    if (state.ascended && !prev.current.ascended) setCelebration({ type: 'ascension' })
    else if (state.rank !== prev.current.rank) setCelebration({ type: 'rank', rank: state.rank })
    else if (level > prev.current.level) setCelebration({ type: 'level', level })
    if (level > prev.current.level || state.rank !== prev.current.rank || (state.ascended && !prev.current.ascended)) {
      if (state.rewards.equipped.sound) playLevelSound(state.rewards.equipped.levelFx)
    }
    prev.current = { level, rank: state.rank, ascended: state.ascended }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // After every change, check for anything newly earned (bosses, dungeons, goals, achievements,
  // titles, earned themes, loot, rewards).
  const update = useCallback((change: (s: GameState) => GameState) => setState((s) => {
      const today = dateKey()
      return awardUnlocks(checkAdventure(change(s), today), today)
    }), [])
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

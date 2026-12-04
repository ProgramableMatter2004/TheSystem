// Pop-up System notices at the top of the screen: loot found, titles earned, rewards unlocked.
// Shows one at a time. Tap OK to dismiss; it also fades out on its own after a few seconds.
import { useEffect } from 'react'
import { Panel } from './ui'
import { useGame } from '../state/GameContext'
import { dismissNotice } from '../state/rewardActions'

const MARK: Record<string, string> = { loot: '◆', title: '★', reward: '♥', theme: '✦', achievement: '♛', event: '!' }

export function Notices() {
  const { state, update, celebration } = useGame()
  const notice = state.rewards.notices[0]

  useEffect(() => {
    if (!notice || celebration) return
    const id = notice.id
    const timer = window.setTimeout(() => update((s) => dismissNotice(s, id)), 6000)
    return () => window.clearTimeout(timer)
  }, [notice, celebration, update])

  // Level-up screens go first; notices wait behind them.
  if (!notice || celebration) return null
  return (
    <div className="notice-stack" role="status" aria-live="polite">
      <Panel hero className="notice-pop" key={notice.id}>
        <span className="alert-mark" aria-hidden="true">
          {MARK[notice.kind] ?? '!'}
        </span>
        <div className="notice-text">
          <div className="label">System notice</div>
          <b>{notice.title}</b>
          <div className="hint" style={{ fontSize: '0.85rem' }}>
            {notice.detail}
          </div>
        </div>
        <button className="chip" onClick={() => update((s) => dismissNotice(s, notice.id))}>
          OK
        </button>
      </Panel>
    </div>
  )
}

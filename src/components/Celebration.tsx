// Full-screen "LEVEL UP" / "RANK UP" moment.
import { useGame } from '../state/GameContext'
import { RankBadge, SysTag } from './ui'

export function Celebration() {
  const { celebration, dismissCelebration } = useGame()
  if (!celebration) return null
  return (
    <div className="overlay celebrate" onClick={dismissCelebration} role="dialog" aria-modal="true">
      <div className="celebrate-inner">
        <div className="celebrate-ring" />
        <SysTag>System notice</SysTag>
        {celebration.type === 'level' ? (
          <>
            <h1 className="celebrate-title">Level up</h1>
            <div className="celebrate-num">{celebration.level}</div>
          </>
        ) : (
          <>
            <h1 className="celebrate-title">Rank up</h1>
            <div style={{ margin: '12px 0' }}>
              <RankBadge rank={celebration.rank} size={120} />
            </div>
          </>
        )}
        <button className="btn" onClick={dismissCelebration}>
          Continue
        </button>
      </div>
    </div>
  )
}

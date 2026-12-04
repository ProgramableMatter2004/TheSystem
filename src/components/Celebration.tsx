// Full-screen "LEVEL UP", "RANK UP" and "ASCENSION" moments.
import { useGame } from '../state/GameContext'
import { Panel, RankBadge, SysTag } from './ui'

export function Celebration() {
  const { celebration, dismissCelebration } = useGame()
  if (!celebration) return null
  return (
    <div className="overlay celebrate" role="dialog" aria-modal="true">
      <div className="celebrate-ring" aria-hidden="true" />
      <Panel hero>
        <div className="celebrate-inner">
          <SysTag>System notice</SysTag>
          {celebration.type === 'level' && (
            <>
              <h1 className="celebrate-title">Level up</h1>
              <div className="celebrate-num">{String(celebration.level).padStart(2, '0')}</div>
              <p className="hint" style={{ margin: 0 }}>Your growth has been recorded.</p>
            </>
          )}
          {celebration.type === 'rank' && (
            <>
              <h1 className="celebrate-title">Rank up</h1>
              <RankBadge rank={celebration.rank} size="xl" />
              <p className="hint" style={{ margin: 0 }}>Every gate cleared. This rank is yours for good.</p>
            </>
          )}
          {celebration.type === 'ascension' && (
            <>
              <h1 className="celebrate-title">Ascension</h1>
              <RankBadge rank="S" size="xl" />
              <p style={{ margin: 0 }}>
                You have reached Level 100 and cleared every gate. The System now wears your color: violet, permanently.
              </p>
            </>
          )}
          <button className="btn block" onClick={dismissCelebration}>
            {celebration.type === 'ascension' ? 'Ascend' : 'Continue'}
          </button>
        </div>
      </Panel>
    </div>
  )
}

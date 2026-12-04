// Full-screen "LEVEL UP", "RANK UP" and "ASCENSION" moments.
import { useGame } from '../state/GameContext'
import { Panel, RankBadge, SysTag } from './ui'

export function Celebration() {
  const { celebration, dismissCelebration, state } = useGame()
  if (!celebration) return null
  // The level-up pack (Shop > Gear) picks the animation.
  const fx = state.rewards.equipped.levelFx
  return (
    <div className={`overlay celebrate fx-${fx}`} role="dialog" aria-modal="true">
      <div className="celebrate-ring" aria-hidden="true" />
      {fx === 'shatter' && (
        <div className="fx-shards" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <i key={i} style={{ ['--a' as string]: `${i * (360 / 14)}deg`, ['--d' as string]: `${120 + (i % 3) * 50}px` }} />
          ))}
        </div>
      )}
      {fx === 'surge' && <div className="fx-beam" aria-hidden="true" />}
      {fx === 'bloom' && (
        <div className="fx-bloom" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      )}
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

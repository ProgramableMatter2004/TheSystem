// Stat details and the next rank gate.
import { Bar, Panel, RankBadge, SysTag } from '../components/ui'
import { useGame } from '../state/GameContext'
import { levelFromXp, nextGate, statLevelFromXp } from '../game/progression'
import { STATS, STAT_KEYS } from '../game/stats'

export function Stats() {
  const { state } = useGame()
  const level = levelFromXp(state.totalXp).level
  const gate = nextGate(state.rank)

  return (
    <div className="stack">
      <div className="topline">
        <span>SYSTEM // STATS</span>
        <span />
      </div>
      <Panel hero title="Rank">
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <RankBadge rank={state.rank} />
          <div>
            <SysTag>Current rank</SysTag>
            <p className="hint" style={{ margin: '6px 0 0' }}>
              Ranks are permanent. To rank up you need the Player level <b>and</b> every stat at the minimum, so no area gets left
              behind.
            </p>
          </div>
        </div>
        {gate ? (
          <div style={{ marginTop: 14 }}>
            <p className="label">Gate to rank {gate.rank}</p>
            <div className="gate-row">
              <span>Player level {gate.level}</span>
              <span className={level >= gate.level ? 'ok' : ''}>
                {level >= gate.level ? '✓' : `${level} / ${gate.level}`}
              </span>
            </div>
            {STAT_KEYS.map((k) => {
              const lv = statLevelFromXp(state.statXp[k]).level
              return (
                <div className="gate-row" key={k}>
                  <span style={{ color: STATS[k].color }}>
                    {k} level {gate.minStat}
                  </span>
                  <span className={lv >= gate.minStat ? 'ok' : ''}>{lv >= gate.minStat ? '✓' : `${lv} / ${gate.minStat}`}</span>
                </div>
              )
            })}
          </div>
        ) : (
          <p>Highest rank reached.</p>
        )}
      </Panel>

      <Panel title="Stats">
        <div className="stat-list">
          {STAT_KEYS.map((k) => {
            const info = STATS[k]
            const { level, progress } = statLevelFromXp(state.statXp[k])
            return (
              <div key={k} className="stat-detail" style={{ ['--c' as string]: info.color }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span>
                    <b className="mono" style={{ color: info.color, fontSize: '0.85rem' }}>
                      {k}
                    </b>{' '}
                    {info.name} <span className="hint">· {info.group}</span>
                  </span>
                  <span className="mono" style={{ fontSize: '0.8rem' }}>
                    LV {level}
                  </span>
                </div>
                <Bar value={progress} color={info.color} />
                <span className="hint">{info.fedBy}</span>
              </div>
            )
          })}
        </div>
      </Panel>
    </div>
  )
}

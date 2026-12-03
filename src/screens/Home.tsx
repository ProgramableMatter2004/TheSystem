// The Status screen: who you are, your body diagram, and today at a glance.
import { BodyDiagram } from '../components/BodyDiagram'
import { Bar, Panel, RankBadge, SysTag } from '../components/ui'
import { useGame } from '../state/GameContext'
import { levelFromXp, statLevelFromXp } from '../game/progression'
import { STATS } from '../game/stats'
import { MOOD_LABELS, isCleared } from '../game/daily'
import type { StatKey } from '../game/types'

function StatChip({ k, onClick }: { k: StatKey; onClick: () => void }) {
  const { state } = useGame()
  const info = STATS[k]
  const { level, progress } = statLevelFromXp(state.statXp[k])
  return (
    <button className="stat-chip" style={{ ['--c' as string]: info.color }} onClick={onClick} aria-label={`${info.name} level ${level}`}>
      <span className="stat-code">{k}</span>
      <span className="stat-lv">{level}</span>
      <Bar value={progress} color={info.color} />
    </button>
  )
}

const CONDITION_NOTE = { normal: '', rest: 'Rest day', sick: 'Recovery mode', injured: 'Injured' }

export function Home({ goTo, openCheckIn }: { goTo: (tab: 'quests' | 'stats') => void; openCheckIn: () => void }) {
  const { state, today } = useGame()
  const profile = state.profile!
  const lv = levelFromXp(state.totalXp)
  const day = state.days[today]
  const done = day?.quests.filter((q) => q.done).length ?? 0
  const total = day?.quests.length ?? 0
  const chip = (k: StatKey) => <StatChip k={k} onClick={() => goTo('stats')} />

  return (
    <div className="stack">
      <Panel>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <RankBadge rank={state.rank} size={62} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <SysTag>Player</SysTag>
            <h1 style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile.name}</h1>
            <div style={{ display: 'flex', justifyContent: 'space-between', margin: '6px 0 4px' }}>
              <span className="display" style={{ fontSize: '0.8rem' }}>
                LV <b style={{ fontSize: '1.1rem', color: 'var(--glow)' }}>{lv.level}</b>
              </span>
              <span className="hint">
                {lv.needed ? `${lv.intoLevel} / ${lv.needed} XP` : 'MAX'}
              </span>
            </div>
            <Bar value={lv.progress} />
          </div>
        </div>
        <div className="home-meta">
          <span>
            Streak <b>{state.streak}</b>
          </span>
          <span>
            Best <b>{state.bestStreak}</b>
          </span>
          <span>
            Total XP <b>{state.totalXp.toLocaleString()}</b>
          </span>
        </div>
      </Panel>

      <Panel title="Status">
        <div className="body-grid">
          <div className="body-top">{chip('CHA')}</div>
          <div className="body-side body-left">
            {chip('INT')}
            {chip('STR')}
          </div>
          <div className="body-figure">
            <BodyDiagram statXp={state.statXp} rank={state.rank} />
          </div>
          <div className="body-side body-right">
            {chip('SPR')}
            {chip('VIT')}
          </div>
          <div className="body-bottom">
            {chip('DIS')}
            {chip('END')}
            {chip('WLT')}
          </div>
        </div>
      </Panel>

      <Panel title="Today">
        {!day ? (
          <>
            <p style={{ marginTop: 0 }}>Your daily quests are locked until you report your status.</p>
            <button className="btn block" onClick={openCheckIn}>
              Daily check-in
            </button>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span>
                Mood: <b>{day.mood ? MOOD_LABELS[day.mood] : '-'}</b>
                {CONDITION_NOTE[day.condition] && <span className="hint"> · {CONDITION_NOTE[day.condition]}</span>}
              </span>
              <span className="display" style={{ fontSize: '0.8rem', color: isCleared(day) ? 'var(--ok)' : undefined }}>
                {done}/{total}
              </span>
            </div>
            <Bar value={total ? done / total : 0} color={isCleared(day) ? 'var(--ok)' : undefined} />
            <button className="btn block" style={{ marginTop: 14 }} onClick={() => goTo('quests')}>
              {isCleared(day) ? 'All quests cleared' : 'Open quests'}
            </button>
          </>
        )}
      </Panel>
    </div>
  )
}

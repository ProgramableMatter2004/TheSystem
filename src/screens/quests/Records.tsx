// The trophy room: personal records, achievements (some hidden) and season trophies.
import { Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { ACHIEVEMENTS, SEASONS } from '../../data/adventure'
import { records } from '../../game/adventure'
import { levelFromXp } from '../../game/progression'
import { money } from '../../game/money'
import { hoursText } from '../../game/body'

function Line({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="money-line">
      <span>{label}</span>
      <span className="mono">{value}</span>
    </div>
  )
}

export function RecordsSection() {
  const { state } = useGame()
  const r = records(state)
  const earned = state.adventure.achievements
  const trophies = Object.entries(earned).filter(([k]) => k.startsWith('season:'))
  const visible = ACHIEVEMENTS.filter((a) => !a.hidden || earned[a.id])
  const hiddenLeft = ACHIEVEMENTS.filter((a) => a.hidden && !earned[a.id]).length
  const got = ACHIEVEMENTS.filter((a) => earned[a.id]).length

  return (
    <>
      <Panel hero title="Records">
        <Line label="Level" value={levelFromXp(r.totalXp).level} />
        <Line label="Total XP" value={r.totalXp.toLocaleString()} />
        <Line label="Best streak" value={`${r.bestStreak} days`} />
        <Line label="Days cleared" value={r.daysCleared} />
        <Line label="Quests completed" value={r.questsDone} />
        <Line label="Check-ins" value={r.checkins} />
        <Line label="Workouts" value={r.workouts} />
        <Line label="Cardio" value={`${Math.round(r.cardioMinutes)} min`} />
        {r.bestLift.weight > 0 && <Line label="Heaviest set" value={`${r.bestLift.weight} lb ${r.bestLift.exercise}`} />}
        {r.longestSleep > 0 && <Line label="Longest sleep" value={hoursText(r.longestSleep)} />}
        <Line label="Saved toward goals" value={money(r.saved, false)} />
        <Line label="Debts cleared" value={r.debtsCleared} />
        <Line label="Bosses defeated" value={r.bosses} />
        <Line label="Dungeons cleared" value={r.dungeons} />
        <Line label="Challenges finished" value={r.challenges} />
        <Line label="Encounters done" value={r.encounters} />
        <Line label="Loot found" value={r.loot} />
      </Panel>

      <Panel title="Achievements" aside={`${got} / ${ACHIEVEMENTS.length}`}>
        <div className="trophy-grid">
          {visible.map((a) => (
            <div key={a.id} className={`trophy ${earned[a.id] ? 'on' : ''}`}>
              <span className="trophy-mark" aria-hidden="true">
                {earned[a.id] ? '♛' : '◇'}
              </span>
              <b>{a.name}</b>
              <span className="hint">{a.how}</span>
              {earned[a.id] && <span className="mono hint">{earned[a.id]}</span>}
            </div>
          ))}
          {Array.from({ length: hiddenLeft }, (_, i) => (
            <div key={`h${i}`} className="trophy hidden">
              <span className="trophy-mark" aria-hidden="true">
                ?
              </span>
              <b>???</b>
              <span className="hint">Hidden</span>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Season trophies">
        {trophies.length === 0 ? (
          <p className="hint" style={{ margin: 0 }}>
            Clear 30 days in one season to earn its trophy.
          </p>
        ) : (
          trophies.map(([k, date]) => {
            const [id, year] = k.slice(7).split('-')
            return <Line key={k} label={`${SEASONS[id as keyof typeof SEASONS]?.name ?? id} ${year}`} value={date} />
          })
        )}
      </Panel>
    </>
  )
}

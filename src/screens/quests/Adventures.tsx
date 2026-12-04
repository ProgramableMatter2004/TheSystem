// Adventures: the season, this week's event, the monthly boss, dungeons and big challenges.
import { Bar, Panel, SysTag } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { CHALLENGES, DUNGEONS, EVENT_BOOST_PCT, SEASON_BOOST_PCT, SEASON_CLEARS } from '../../data/adventure'
import {
  abandonDungeon, activeDungeon, activeEncounter, answerEncounter, bossDamage, bossFor, challengeDayMet, challengeDef, challengeProgress, dungeonDays,
  enterDungeon, gainedSince, quitChallenge, seasonFor, seasonKey, startChallenge, tickChallenge, weekStart, weeklyEvent,
} from '../../game/adventure'
import { STATS } from '../../game/stats'
import { addDays, monthOf, parseKey } from '../../game/dates'
import { isCleared } from '../../game/daily'
import type { GameState } from '../../game/types'

const daysLeftInMonth = (today: string) => {
  const d = parseKey(today)
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate()
}

/** A random encounter card. Used here and on STATUS. */
export function EncounterCard() {
  const { state, today, update } = useGame()
  const hour = new Date().getHours()
  const e = activeEncounter(state, today, hour)
  if (!e) return null
  return (
    <Panel hero title="Random encounter" aside={<span style={{ color: STATS[e.def.stats[0]].color }}>+{e.def.xp} {e.def.stats.join(' ')}</span>}>
      <SysTag>A wild quest appears</SysTag>
      <h3 style={{ margin: '8px 0 4px', fontSize: '1.15rem' }}>{e.def.title}</h3>
      <p className="hint" style={{ marginTop: 0 }}>
        {e.def.detail} Skipping costs nothing. It fades at midnight.
      </p>
      <div className="row">
        <button className="btn" onClick={() => update((s) => answerEncounter(s, today, hour, true))}>
          Done
        </button>
        <button className="btn ghost" onClick={() => update((s) => answerEncounter(s, today, hour, false))}>
          Skip
        </button>
      </div>
    </Panel>
  )
}

function SeasonPanel() {
  const { state, today } = useGame()
  const season = seasonFor(today)
  const key = seasonKey(today)
  const cleared = Object.values(state.days).filter((d) => seasonKey(d.date) === key && isCleared(d)).length
  const won = !!state.adventure.achievements[`season:${key}`]
  return (
    <Panel title={season.name} aside={`+${SEASON_BOOST_PCT}% ${season.boost.join(' ')}`}>
      <p className="hint" style={{ marginTop: 0 }}>
        {season.detail}
      </p>
      <div className="money-line">
        <span>Season trophy: clear {SEASON_CLEARS} days</span>
        <span className="mono" style={{ color: won ? 'var(--ok)' : undefined }}>
          {won ? 'EARNED' : `${Math.min(cleared, SEASON_CLEARS)} / ${SEASON_CLEARS}`}
        </span>
      </div>
      <Bar value={cleared / SEASON_CLEARS} />
    </Panel>
  )
}

function EventPanel() {
  const { state, today } = useGame()
  const event = weeklyEvent(today)
  const week = weekStart(today)
  const snap = state.adventure.weekSnaps[week]
  const got = snap ? gainedSince(snap, { totalXp: state.totalXp, statXp: state.statXp, gold: state.gold })[event.stat] : 0
  const done = state.adventure.claimed.includes(`event:${week}`)
  const color = STATS[event.stat].color
  return (
    <Panel title="Weekly event" aside={`ENDS ${addDays(week, 6).slice(5)}`}>
      <h3 style={{ margin: '0 0 4px', color }}>{event.name}</h3>
      <p className="hint" style={{ marginTop: 0 }}>
        {event.detail} All {event.stat} XP gets +{EVENT_BOOST_PCT}% this week.
      </p>
      <div className="money-line">
        <span>Bonus: earn {event.goal} {event.stat} XP for 150 Gold</span>
        <span className="mono" style={{ color: done ? 'var(--ok)' : color }}>
          {done ? 'DONE' : `${got} / ${event.goal}`}
        </span>
      </div>
      <Bar value={got / event.goal} color={color} />
    </Panel>
  )
}

function BossPanel() {
  const { state, today } = useGame()
  const month = monthOf(today)
  const boss = bossFor(month)
  const dmg = Math.min(boss.hp, bossDamage(state, month))
  const result = state.adventure.bosses[month]
  const color = STATS[boss.weak].color
  return (
    <Panel hero title="Monthly boss" aside={result === 'defeated' ? <span style={{ color: 'var(--ok)' }}>DEFEATED</span> : `${daysLeftInMonth(today)} DAYS LEFT`}>
      <h3 style={{ margin: '0 0 4px' }}>{boss.name}</h3>
      <p className="hint" style={{ marginTop: 0 }}>
        {boss.detail} Every XP you earn this month is a hit. <span style={{ color }}>{boss.weak}</span> XP hits twice as hard.
      </p>
      <div className="money-line">
        <span>HP</span>
        <span className="mono" style={{ color: 'var(--danger)' }}>
          {(boss.hp - dmg).toLocaleString()} / {boss.hp.toLocaleString()}
        </span>
      </div>
      <Bar value={1 - dmg / boss.hp} color="var(--danger)" />
      <p className="hint" style={{ marginBottom: 0 }}>
        Defeat it before the month ends: +200 XP, 400 Gold and a Double XP Scroll. If it survives, it just escapes. No penalty.
      </p>
    </Panel>
  )
}

function DungeonPanel() {
  const { state, today, update } = useGame()
  const run = activeDungeon(state)
  if (run) {
    const def = DUNGEONS.find((d) => d.id === run.defId)!
    const days = dungeonDays(state, run)
    return (
      <Panel hero title="Dungeon" aside={`DAY ${Math.min(days.length, days.findIndex((d) => d.date === today) + 1)} / ${def.days}`}>
        <h3 style={{ margin: '0 0 4px' }}>{def.name}</h3>
        <p className="hint" style={{ marginTop: 0 }}>
          {def.rule} Miss a day and it collapses.
        </p>
        <div className="dungeon-days">
          {days.map((d, i) => (
            <span key={d.date} className={`dungeon-day ${d.met ? 'met' : d.date < today ? 'missed' : d.date === today ? 'today' : ''}`}>
              {d.met ? '✓' : i + 1}
            </span>
          ))}
        </div>
        <p className="hint">
          Clear reward: +{def.xp} {def.stats.join('/')} XP, {def.gold} Gold and a Streak Shield.
        </p>
        <button className="link-btn" onClick={() => update((s) => abandonDungeon(s, today))}>
          LEAVE DUNGEON
        </button>
      </Panel>
    )
  }
  return (
    <Panel title="Dungeons" aside="3 TO 5 DAYS">
      <p className="hint" style={{ marginTop: 0 }}>
        Short runs with one rule a day. Enter one when you want a push. One at a time.
      </p>
      {DUNGEONS.map((d) => (
        <div key={d.id} className="cosmetic-row">
          <div className="cosmetic-text">
            <b>{d.name}</b> <span className="hint">· {d.days} days</span>
            <div className="hint" style={{ fontSize: '0.82rem' }}>
              {d.rule} +{d.xp} XP, {d.gold} Gold
            </div>
          </div>
          <button className="chip" onClick={() => update((s) => enterDungeon(s, today, d.id))}>
            Enter
          </button>
        </div>
      ))}
    </Panel>
  )
}

function challengeToday(state: GameState, today: string, id: string) {
  const run = state.adventure.challenges.find((c) => c.id === id)!
  if (run.defId === 'book-month') return run.ticks.includes(monthOf(today))
  return challengeDayMet(state, run, today) === true
}

function ChallengesPanel() {
  const { state, today, update } = useGame()
  const active = state.adventure.challenges.filter((c) => c.status === 'active')
  return (
    <Panel title="Big challenges">
      {active.map((run) => {
        const def = challengeDef(run.defId)!
        const n = challengeProgress(state, run, today)
        const doneToday = challengeToday(state, today, run.id)
        return (
          <div key={run.id} style={{ marginBottom: 14 }}>
            <div className="money-line strong">
              <span>{def.name}</span>
              <span className="mono">
                {n} / {def.length} {def.unit === 'book' ? 'books' : 'days'}
              </span>
            </div>
            <Bar value={n / def.length} />
            <div className="row" style={{ marginTop: 8 }}>
              {run.defId === 'discipline-75' ? (
                <span className="hint">{doneToday ? 'Today counts. ✓' : 'Clear every quest today to keep it going.'}</span>
              ) : (
                <button className="btn" disabled={doneToday} onClick={() => update((s) => tickChallenge(s, today, run.id))}>
                  {run.defId === 'book-month' ? (doneToday ? 'Book done this month' : 'I finished a book') : doneToday ? 'Clean today ✓' : 'I stayed clean today'}
                </button>
              )}
            </div>
            <button className="link-btn" onClick={() => update((s) => quitChallenge(s, today, run.id))}>
              GIVE UP
            </button>
          </div>
        )
      })}
      {CHALLENGES.filter((c) => !active.some((a) => a.defId === c.id)).map((c) => (
        <div key={c.id} className="cosmetic-row">
          <div className="cosmetic-text">
            <b>{c.name}</b>
            <div className="hint" style={{ fontSize: '0.82rem' }}>
              {c.detail} Reward: +{c.xp} XP, {c.gold} Gold.
            </div>
          </div>
          <button className="chip" onClick={() => update((s) => startChallenge(s, today, c.id))}>
            Start
          </button>
        </div>
      ))}
    </Panel>
  )
}

export function Adventures() {
  return (
    <>
      <EncounterCard />
      <BossPanel />
      <EventPanel />
      <DungeonPanel />
      <ChallengesPanel />
      <SeasonPanel />
    </>
  )
}

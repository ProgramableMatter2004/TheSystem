// The Status screen: player window, stat radar, and today's quests at a glance.
import { Bar, Panel, RankBadge, Segments } from '../components/ui'
import { StatRadar } from '../components/StatRadar'
import { BodyScan } from '../components/BodyScan'
import { useGame } from '../state/GameContext'
import { questAward, toggleQuest, updateSettings } from '../state/actions'
import { levelFromXp, nextGate, statLevelFromXp } from '../game/progression'
import { STATS, STAT_KEYS } from '../game/stats'
import { MOOD_LABELS, isCleared } from '../game/daily'
import { daysBetween, dateKey } from '../game/dates'
import type { StatKey } from '../game/types'
import { nextPayPeriod, previewPaycheck } from '../game/pay'
import { billsDueSoon, money, shortDate } from '../game/money'
import { dueText } from './money/helpers'
import { dayTotals, expiringSoon } from '../game/food'
import { hoursText } from '../game/body'
import { scoreFor } from '../state/bodyActions'
import { addDays } from '../game/dates'
import { titleById } from '../data/titles'
import { EncounterCard } from './quests/Adventures'
import { Alerts } from '../components/Alerts'
import { habitsFor, isDone } from '../game/habits'
import { toggleHabit } from '../state/habitActions'
import { activeDungeon, bossDamage, bossFor, dungeonDays, weeklyEvent } from '../game/adventure'
import { DUNGEONS } from '../data/adventure'
import { monthOf } from '../game/dates'

const CONDITION_NOTE = { normal: '', rest: 'Rest day', sick: 'Recovery mode', injured: 'Injured' }

export function Home({ goTo, openCheckIn }: { goTo: (tab: 'quests' | 'stats' | 'money' | 'body' | 'fuel' | 'adventures' | 'habits' | 'journal') => void; openCheckIn: () => void }) {
  const { state, today, update } = useGame()
  const profile = state.profile!
  const lv = levelFromXp(state.totalXp)
  const day = state.days[today]
  const done = day?.quests.filter((q) => q.done).length ?? 0
  const total = day?.quests.length ?? 0
  const dayNumber = daysBetween(dateKey(new Date(state.createdAt)), today) + 1
  const levels = Object.fromEntries(STAT_KEYS.map((k) => [k, statLevelFromXp(state.statXp[k]).level])) as Record<StatKey, number>
  const gate = nextGate(state.rank)
  const ownsBody = state.owned.includes('body-scan')
  const showBody = ownsBody && state.settings.homeView === 'body'
  // Next few quests still to do (penalties first).
  const upNext = day?.quests.filter((q) => !q.done).slice(0, 3) ?? []
  // Wealth readout: next paycheck and bills due in the next 3 days.
  const period = nextPayPeriod(today, profile.paySchedule, state.money.pay)
  const check = previewPaycheck(period, profile, state.money.pay, state.money.shifts)
  const due = billsDueSoon(state.money.bills, today, 3)
  // Body readout: food so far, last night's sleep, training this week, food to use up.
  const eaten = dayTotals(state.food, today)
  const night = state.body.sleep.find((x) => x.date === today)
  const trained = state.body.workouts.filter((w) => w.date > addDays(today, -7)).length
  const expiring = expiringSoon(state.food, today, 1)
  const title = titleById(state.rewards.activeTitle)
  // Adventure readout: this week's event, the monthly boss, a dungeon in progress.
  const event = weeklyEvent(today)
  const boss = bossFor(monthOf(today))
  const bossHp = Math.max(0, boss.hp - bossDamage(state, monthOf(today)))
  const run = activeDungeon(state)
  const runDef = run && DUNGEONS.find((d) => d.id === run.defId)
  const runDone = run ? dungeonDays(state, run).filter((d) => d.met).length : 0
  const doubleXp = state.rewards.doubleXpDate === today
  // Habits due today, tap to tick.
  const habits = habitsFor(state.habits, today)
  const habitsDone = habits.filter((h) => isDone(state.habits, h.id, today)).length

  return (
    <div className="stack">
      <div className="topline">
        <span>SYSTEM // {state.ascended ? 'ASCENDED' : 'ONLINE'}</span>
        <span>DAY {String(dayNumber).padStart(3, '0')}</span>
      </div>

      <Alerts goTo={(where) => goTo(where)} />

      <Panel hero>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div className="label">Player</div>
            <h1 style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile.name}</h1>
            {title && <div className="title-tag">{title.name}</div>}
          </div>
          <RankBadge rank={state.rank} />
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', margin: '10px 0 8px' }}>
          <span className="hint">
            Level <b style={{ fontSize: '1.4rem', fontWeight: 600, color: 'var(--text-strong)' }}>{String(lv.level).padStart(2, '0')}</b>
          </span>
          <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-faint)' }}>
            {lv.needed ? `${lv.intoLevel} / ${lv.needed} XP` : 'MAX LEVEL'}
          </span>
        </div>
        <Segments value={lv.progress} />
        {doubleXp && (
          <div style={{ marginTop: 8 }}>
            <span className="boost-tag">DOUBLE XP ACTIVE TODAY</span>
          </div>
        )}
        <div className="home-meta">
          <span>
            Streak <b>{state.streak}</b>
          </span>
          <span>
            Gold <b style={{ color: 'var(--gold)' }}>{state.gold.toLocaleString()}</b>
          </span>
          <span>
            Mood <b style={{ color: 'var(--ok)' }}>{day?.mood ? MOOD_LABELS[day.mood] : '-'}</b>
          </span>
        </div>
      </Panel>

      <EncounterCard />

      <Panel title="Stats" aside={gate ? `Rank ${gate.rank} gate: all ${gate.minStat}+` : 'All gates cleared'}>
        {/* The aura (Shop > Gear) and rank glow wrap the stats picture. */}
        <div className="stats-aura">
          {showBody ? (
            <BodyScan levels={levels} onClick={() => goTo('stats')} />
          ) : (
            <StatRadar levels={levels} level={lv.level} progress={lv.progress} gateStat={gate?.minStat ?? null} onClick={() => goTo('stats')} />
          )}
        </div>
        <button className="link-btn" style={{ display: 'block', margin: '4px auto 0' }} onClick={() => goTo('stats')}>
          ALL STATS AND RANK GATES →
        </button>
        {ownsBody && (
          <div className="chips" style={{ justifyContent: 'center', marginTop: 8 }}>
            <button className={`chip ${!showBody ? 'on' : ''}`} onClick={() => update((s) => updateSettings(s, { homeView: 'radar' }))}>
              Radar
            </button>
            <button className={`chip ${showBody ? 'on' : ''}`} onClick={() => update((s) => updateSettings(s, { homeView: 'body' }))}>
              Body scan
            </button>
          </div>
        )}
      </Panel>

      <Panel title="Daily quest" aside={day ? <span style={{ color: isCleared(day) ? 'var(--ok)' : undefined }}>{done} / {total}</span> : undefined}>
        {!day ? (
          <>
            <p style={{ marginTop: 0 }}>Today's quests unlock when you report your status.</p>
            <button className="btn block" onClick={openCheckIn}>
              Daily check-in
            </button>
          </>
        ) : isCleared(day) ? (
          <p style={{ margin: 0, color: 'var(--ok)' }}>All quests cleared. The System acknowledges your effort.</p>
        ) : (
          <div className="quest-mini-list">
            {CONDITION_NOTE[day.condition] && <span className="hint">{CONDITION_NOTE[day.condition]}</span>}
            {upNext.map((q) => (
              <button key={q.uid} className={`quest-mini ${q.kind}`} onClick={() => update((s) => toggleQuest(s, today, q.uid))}>
                <span className="quest-mini-box" aria-hidden="true" />
                <span className="quest-mini-title">{q.title}</span>
                <span className="mono quest-mini-xp" style={{ color: STATS[q.stats[0]].color }}>
                  {q.stats[0]} +{questAward(state, today, q)}
                </span>
              </button>
            ))}
          </div>
        )}
        {day && (
          <button className="link-btn" onClick={() => goTo('quests')}>
            VIEW ALL QUESTS →
          </button>
        )}
      </Panel>

      {habits.length > 0 && (
        <Panel title="Habits" aside={`${habitsDone} / ${habits.length}`}>
          <div className="chips">
            {habits.map((h) => {
              const on = isDone(state.habits, h.id, today)
              return (
                <button key={h.id} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => update((s) => toggleHabit(s, today, h.id))}>
                  {on ? '✓ ' : ''}
                  {h.name}
                </button>
              )
            })}
          </div>
          <button className="link-btn" onClick={() => goTo('habits')}>
            HABIT TRACKER →
          </button>
        </Panel>
      )}

      <Panel title="Adventure">
        <button className="tap-panel" onClick={() => goTo('adventures')}>
          <div className="money-line">
            <span>Event</span>
            <span className="mono" style={{ color: STATS[event.stat].color }}>
              {event.name} · +25% {event.stat}
            </span>
          </div>
          <div className="money-line">
            <span>Boss</span>
            <span className="mono" style={{ color: state.adventure.bosses[monthOf(today)] === 'defeated' ? 'var(--ok)' : 'var(--danger)' }}>
              {state.adventure.bosses[monthOf(today)] === 'defeated' ? 'DEFEATED' : `${bossHp.toLocaleString()} HP`}
            </span>
          </div>
          <Bar value={bossHp / boss.hp} color="var(--danger)" />
          {run && runDef && (
            <div className="money-line">
              <span>{runDef.name}</span>
              <span className="mono">
                {runDone} / {runDef.days} days
              </span>
            </div>
          )}
        </button>
        <button className="link-btn" onClick={() => goTo('adventures')}>
          OPEN ADVENTURES →
        </button>
      </Panel>

      <Panel title="Body" aside={state.body.active ? <span style={{ color: 'var(--stat-str)' }}>WORKOUT IN PROGRESS</span> : undefined}>
        <button className="tap-panel" onClick={() => goTo('fuel')}>
          <div className="money-line">
            <span>Fuel today</span>
            <span className="mono" style={{ color: 'var(--stat-vit)' }}>
              {Math.round(eaten.calories)} / {profile.macros.calories} kcal · {Math.round(eaten.protein)} g P
            </span>
          </div>
        </button>
        <button className="tap-panel" onClick={() => goTo('body')}>
          <div className="money-line">
            <span>Last night</span>
            <span className="mono">{night ? `${hoursText(night.hours)} · score ${scoreFor(state, night)}` : state.body.sleepStarted ? 'sleeping…' : 'not logged'}</span>
          </div>
          <div className="money-line">
            <span>Workouts this week</span>
            <span className="mono" style={{ color: 'var(--stat-str)' }}>{trained}</span>
          </div>
        </button>
        {expiring.map((x) => (
          <div key={x.id} className="money-line" style={{ color: x.daysLeft < 0 ? 'var(--danger)' : 'var(--gold)' }}>
            <span>{x.name}</span>
            <span className="mono">{x.daysLeft < 0 ? 'expired' : x.daysLeft === 0 ? 'use today' : 'use tomorrow'}</span>
          </div>
        ))}
        <button className="link-btn" onClick={() => goTo(state.body.active || state.body.sleepStarted ? 'body' : 'fuel')}>
          {state.body.active ? 'BACK TO WORKOUT →' : state.body.sleepStarted ? 'LOG WAKE-UP →' : 'LOG FOOD →'}
        </button>
      </Panel>

      <Panel title="Wealth" aside={`PAYDAY ${shortDate(period.payday).toUpperCase()}`}>
        <div className="money-line strong">
          <span>Next paycheck</span>
          <span className="mono" style={{ color: 'var(--stat-wlt)' }}>{money(check.taxes.net)}</span>
        </div>
        {due.map((s) => (
          <div key={s.bill.id} className="money-line" style={{ color: s.daysLeft < 0 ? 'var(--danger)' : 'var(--gold)' }}>
            <span>{s.bill.name}</span>
            <span className="mono">{money(s.bill.amount)} · {dueText(s)}</span>
          </div>
        ))}
        <button className="link-btn" onClick={() => goTo('money')}>
          OPEN MONEY →
        </button>
      </Panel>
    </div>
  )
}

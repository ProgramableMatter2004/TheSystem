// The Status screen: player window, stat radar, and today's quests at a glance.
import { Panel, RankBadge, Segments } from '../components/ui'
import { StatRadar } from '../components/StatRadar'
import { BodyScan } from '../components/BodyScan'
import { useGame } from '../state/GameContext'
import { toggleQuest, updateSettings } from '../state/actions'
import { levelFromXp, nextGate, statLevelFromXp } from '../game/progression'
import { STATS, STAT_KEYS } from '../game/stats'
import { MOOD_LABELS, isCleared, xpMultiplier } from '../game/daily'
import { daysBetween, dateKey } from '../game/dates'
import type { StatKey } from '../game/types'
import { nextPayPeriod, previewPaycheck } from '../game/pay'
import { billsDueSoon, money, shortDate } from '../game/money'
import { dueText } from './money/helpers'

const CONDITION_NOTE = { normal: '', rest: 'Rest day', sick: 'Recovery mode', injured: 'Injured' }

export function Home({ goTo, openCheckIn }: { goTo: (tab: 'quests' | 'stats' | 'money') => void; openCheckIn: () => void }) {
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

  return (
    <div className="stack">
      <div className="topline">
        <span>SYSTEM // {state.ascended ? 'ASCENDED' : 'ONLINE'}</span>
        <span>DAY {String(dayNumber).padStart(3, '0')}</span>
      </div>

      <Panel hero>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div className="label">Player</div>
            <h1 style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile.name}</h1>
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

      <Panel title="Stats" aside={gate ? `Rank ${gate.rank} gate: all ${gate.minStat}+` : 'All gates cleared'}>
        {showBody ? (
          <BodyScan levels={levels} onClick={() => goTo('stats')} />
        ) : (
          <StatRadar levels={levels} level={lv.level} progress={lv.progress} gateStat={gate?.minStat ?? null} onClick={() => goTo('stats')} />
        )}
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
                  {q.stats[0]} +{Math.max(1, Math.round(q.xp * xpMultiplier(day.condition)))}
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

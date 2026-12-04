// The System Shop: spend Gold, use loot, wear cosmetics and titles, and set real-life rewards.
// Sections: Loot, Looks (themes and cosmetics), Titles, Rewards.
import { useState } from 'react'
import { Panel, SysTag } from '../components/ui'
import { useGame } from '../state/GameContext'
import { buyItem, goldFor, updateSettings } from '../state/actions'
import { SHOP_ITEMS } from '../data/shop'
import { AURAS, BADGES, FRAMES, LEVEL_FX, THEMES, hasCosmetic, type Cosmetic, type CosmeticSlot } from '../data/cosmetics'
import { TITLES, perkText } from '../data/titles'
import { LOOT, LOOT_IDS, activeTheme, realProgress } from '../game/rewards'
import { activateCheatMeal, activateDoubleXp, addRealReward, buyLoot, claimRealReward, equip, removeRealReward, setSound, setTitle } from '../state/rewardActions'
import { NumField } from './money/shared'
import { money } from '../game/money'
import { RANK_ORDER } from '../game/progression'
import { STAT_KEYS } from '../game/stats'
import type { MilestoneKind, Rank, StatKey } from '../game/types'
import { playLevelSound } from '../state/sound'

type Section = 'loot' | 'looks' | 'titles' | 'rewards'
const SECTIONS: Array<[Section, string]> = [
  ['loot', 'Loot'],
  ['looks', 'Looks'],
  ['titles', 'Titles'],
  ['rewards', 'Real rewards'],
]

const GOLD = 'var(--gold)'

function Gold({ n }: { n: number }) {
  return <span style={{ color: GOLD }}>{n.toLocaleString()} Gold</span>
}

// ----- Loot -----

function LootSection() {
  const { state, today, update } = useGame()
  const r = state.rewards
  const doubleOn = r.doubleXpDate === today
  const cheatOn = r.cheatMealDates.includes(today)
  const checkedIn = !!state.days[today]

  return (
    <>
      {LOOT_IDS.map((id) => {
        const info = LOOT[id]
        const have = r.loot[id]
        return (
          <Panel key={id} title={info.name} aside={<Gold n={info.price} />}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span className="loot-count" aria-label={`${have} owned`}>
                ×{have}
              </span>
              <p className="hint" style={{ margin: 0, flex: 1 }}>
                {info.description}
              </p>
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              {id === 'double-xp' && (
                <button className="btn" disabled={have < 1 || doubleOn} onClick={() => update((s) => activateDoubleXp(s, today))}>
                  {doubleOn ? 'Active today' : 'Read scroll'}
                </button>
              )}
              {id === 'cheat-meal' && (
                <button className="btn" disabled={have < 1 || cheatOn || !checkedIn} onClick={() => update((s) => activateCheatMeal(s, today))}>
                  {cheatOn ? 'Used today' : checkedIn ? 'Use today' : 'Check in first'}
                </button>
              )}
              {id === 'streak-shield' && (
                <button className="btn ghost" disabled>
                  {have > 0 ? 'Ready: works by itself' : 'None ready'}
                </button>
              )}
              <button className="btn ghost" disabled={state.gold < info.price} onClick={() => update((s) => buyLoot(s, id))}>
                Buy one
              </button>
            </div>
          </Panel>
        )
      })}

      <Panel title="Recent finds">
        {r.drops.length === 0 ? (
          <p className="hint" style={{ margin: 0 }}>
            Nothing yet. Loot can drop when you clear every quest in a day (about 2 days in 5), every 7 streak days pays a Streak Shield, and
            every 5 levels pays a Double XP Scroll.
          </p>
        ) : (
          r.drops.slice(0, 8).map((d, i) => (
            <div key={i} className="money-line">
              <span>{LOOT[d.id].name}</span>
              <span className="mono hint">
                {d.source} · {d.date.slice(5)}
              </span>
            </div>
          ))
        )}
      </Panel>

      {!state.owned.includes('body-scan') && <BodyScanItem />}

      <Panel title="How to earn Gold">
        <p className="hint" style={{ margin: 0 }}>
          Every quest pays 1 Gold per 5 XP (a 20 XP quest pays {goldFor(20)}). Clearing every quest in a day pays a bonus of {goldFor(25) * 2}. Money, training
          and food rewards pay Gold too.
        </p>
      </Panel>
    </>
  )
}

function BodyScanItem() {
  const { state, update } = useGame()
  const item = SHOP_ITEMS.find((i) => i.id === 'body-scan')!
  const short = item.price - state.gold
  return (
    <Panel hero title={item.name} aside={<Gold n={item.price} />}>
      <p style={{ marginTop: 0 }}>{item.description}</p>
      <button className="btn block" disabled={short > 0} onClick={() => update((s) => updateSettings(buyItem(s, item.id), { homeView: 'body' }))}>
        {short > 0 ? `Need ${short} more Gold` : `Buy for ${item.price} Gold`}
      </button>
    </Panel>
  )
}

// ----- Looks: themes and small cosmetics -----

function Swatch({ c }: { c: Cosmetic }) {
  if (!c.swatch) return null
  return (
    <span className="swatch" aria-hidden="true" style={{ background: c.swatch[0] }}>
      <i style={{ background: `linear-gradient(180deg, transparent 30%, ${c.swatch[1]} 30% 34%, transparent 34%)` }} />
      <i style={{ background: `radial-gradient(circle at 50% 60%, ${c.swatch[2]} 0 22%, transparent 24%)` }} />
    </span>
  )
}

function CosmeticList({ items, slot, title, intro }: { items: Cosmetic[]; slot: CosmeticSlot; title: string; intro: string }) {
  const { state, update } = useGame()
  const worn = slot === 'theme' ? activeTheme(state) : state.rewards.equipped[slot]
  return (
    <Panel title={title}>
      <p className="hint" style={{ marginTop: 0 }}>
        {intro}
      </p>
      {items.map((c) => {
        const have = hasCosmetic(state, c)
        const on = worn === c.id
        return (
          <div key={c.id} className="cosmetic-row">
            <Swatch c={c} />
            <div className="cosmetic-text">
              <b>{c.name}</b>
              <div className="hint" style={{ fontSize: '0.82rem' }}>
                {c.description}
              </div>
              {c.price === null && !have && <div className="title-tag">Earned only · {c.earn?.label}</div>}
            </div>
            {have ? (
              <button
                className={`chip ${on ? 'on' : ''}`}
                onClick={() => {
                  // Before Ascension, System Blue means 'auto', so Ascension still takes over once earned.
                  update((s) => equip(s, slot, slot === 'theme' && c.id === 'blue' && !s.ascended ? 'auto' : c.id))
                  if (slot === 'levelFx' && state.rewards.equipped.sound) playLevelSound(c.id)
                }}
              >
                {on ? 'On' : slot === 'levelFx' ? 'Use' : 'Wear'}
              </button>
            ) : c.price !== null ? (
              <button className="chip" disabled={state.gold < c.price} onClick={() => update((s) => buyItem(s, c.id))}>
                {c.price} G
              </button>
            ) : (
              <span className="chip" aria-label="Locked" style={{ opacity: 0.5 }}>
                Locked
              </span>
            )}
          </div>
        )
      })}
    </Panel>
  )
}

function LooksSection() {
  const { state, update } = useGame()
  const ownsBody = state.owned.includes('body-scan')
  return (
    <>
      <CosmeticList items={THEMES} slot="theme" title="Themes" intro="Changes the color of the whole System. Earned-only themes can never be bought." />
      <CosmeticList items={AURAS} slot="aura" title="Auras" intro="A glow around your stats picture on STATUS. Every rank also makes the standard glow brighter." />
      <CosmeticList items={FRAMES} slot="frame" title="Window frames" intro="The outline of every System window." />
      <CosmeticList items={BADGES} slot="badge" title="Rank badges" intro="The shape of your rank badge." />
      <CosmeticList items={LEVEL_FX} slot="levelFx" title="Level-up packs" intro="The animation and sound when you level or rank up. Tap Use to hear it." />
      <Panel title="Sound">
        <div className="chips">
          <button className={`chip ${state.rewards.equipped.sound ? 'on' : ''}`} onClick={() => update((s) => setSound(s, true))}>
            Level-up sound on
          </button>
          <button className={`chip ${!state.rewards.equipped.sound ? 'on' : ''}`} onClick={() => update((s) => setSound(s, false))}>
            Off
          </button>
        </div>
        <p className="hint" style={{ marginBottom: 0 }}>
          Follows your phone's ringer: on silent, you won't hear it.
        </p>
      </Panel>
      {ownsBody ? (
        <Panel title="Body Scan" aside="Owned">
          <div className="chips">
            <button className={`chip ${state.settings.homeView === 'radar' ? 'on' : ''}`} onClick={() => update((s) => updateSettings(s, { homeView: 'radar' }))}>
              Show radar
            </button>
            <button className={`chip ${state.settings.homeView === 'body' ? 'on' : ''}`} onClick={() => update((s) => updateSettings(s, { homeView: 'body' }))}>
              Show body scan
            </button>
          </div>
        </Panel>
      ) : (
        <BodyScanItem />
      )}
    </>
  )
}

// ----- Titles -----

function TitlesSection() {
  const { state, update } = useGame()
  const r = state.rewards
  return (
    <Panel title="Titles" aside={`${r.titles.length} / ${TITLES.length}`}>
      <p className="hint" style={{ marginTop: 0 }}>
        Wear one title at a time. Its perk boosts XP for that stat. Some titles are hidden until you earn them.
      </p>
      <div className="cosmetic-row">
        <div className="cosmetic-text">
          <b>No title</b>
        </div>
        <button className={`chip ${!r.activeTitle ? 'on' : ''}`} onClick={() => update((s) => setTitle(s, null))}>
          {!r.activeTitle ? 'On' : 'Wear'}
        </button>
      </div>
      {TITLES.map((t) => {
        const have = r.titles.includes(t.id)
        if (t.hidden && !have) {
          return (
            <div key={t.id} className="cosmetic-row" style={{ opacity: 0.5 }}>
              <div className="cosmetic-text">
                <b>???</b>
                <div className="hint" style={{ fontSize: '0.82rem' }}>
                  Hidden title
                </div>
              </div>
            </div>
          )
        }
        const on = r.activeTitle === t.id
        return (
          <div key={t.id} className="cosmetic-row" style={have ? undefined : { opacity: 0.6 }}>
            <div className="cosmetic-text">
              <b>{t.name}</b>
              <div className="hint" style={{ fontSize: '0.82rem' }}>
                {t.how} · <span style={{ color: GOLD }}>{perkText(t.perk)}</span>
              </div>
            </div>
            {have ? (
              <button className={`chip ${on ? 'on' : ''}`} onClick={() => update((s) => setTitle(s, t.id))}>
                {on ? 'On' : 'Wear'}
              </button>
            ) : (
              <span className="chip" style={{ opacity: 0.5 }}>
                Locked
              </span>
            )}
          </div>
        )
      })}
    </Panel>
  )
}

// ----- Real-life rewards -----

const KIND_LABEL: Record<MilestoneKind, string> = { level: 'Level', streak: 'Streak', rank: 'Rank', stat: 'Stat level', savings: 'Savings goal' }

function AddReward() {
  const { state, update } = useGame()
  const [name, setName] = useState('')
  const [cost, setCost] = useState(0)
  const [kind, setKind] = useState<MilestoneKind>('level')
  const [target, setTarget] = useState(10)
  const [stat, setStat] = useState<StatKey>('STR')
  const [rank, setRank] = useState<Rank>('D')
  const goals = state.money.goals
  const [goalId, setGoalId] = useState(goals[0]?.id ?? '')

  const ok = name.trim() && (kind === 'rank' || kind === 'savings' ? (kind === 'savings' ? !!goalId : true) : target > 0)
  const save = () => {
    if (!ok) return
    update((s) => addRealReward(s, { name, cost, kind, target, stat: kind === 'stat' ? stat : undefined, rank: kind === 'rank' ? rank : undefined, goalId: kind === 'savings' ? goalId : undefined }))
    setName('')
    setCost(0)
  }

  return (
    <Panel title="New reward">
      <div className="field">
        <label>Treat yourself to</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. New running shoes" />
      </div>
      <NumField label="About how much" suffix="$" value={cost} onChange={setCost} />
      <p className="label">When I reach</p>
      <div className="chips" style={{ marginBottom: 12 }}>
        {(Object.keys(KIND_LABEL) as MilestoneKind[]).map((k) => (
          <button key={k} className={`chip ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)} disabled={k === 'savings' && goals.length === 0}>
            {KIND_LABEL[k]}
          </button>
        ))}
      </div>
      {kind === 'stat' && (
        <div className="chips" style={{ marginBottom: 12 }}>
          {STAT_KEYS.map((k) => (
            <button key={k} className={`chip ${stat === k ? 'on' : ''}`} onClick={() => setStat(k)}>
              {k}
            </button>
          ))}
        </div>
      )}
      {kind === 'rank' ? (
        <div className="chips" style={{ marginBottom: 12 }}>
          {RANK_ORDER.slice(1).map((k) => (
            <button key={k} className={`chip ${rank === k ? 'on' : ''}`} onClick={() => setRank(k)}>
              Rank {k}
            </button>
          ))}
        </div>
      ) : kind === 'savings' ? (
        <div className="field">
          <label>Goal</label>
          <select value={goalId} onChange={(e) => setGoalId(e.target.value)}>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({money(g.target, false)})
              </option>
            ))}
          </select>
        </div>
      ) : (
        <NumField label={kind === 'streak' ? 'Streak days' : kind === 'stat' ? `${stat} level` : 'Level'} value={target} step={1} onChange={setTarget} />
      )}
      <button className="btn block" disabled={!ok} onClick={save}>
        Add reward
      </button>
    </Panel>
  )
}

function RewardsSection() {
  const { state, today, update } = useGame()
  const list = state.rewards.real
  const [category, setCategory] = useState('fun')
  const ready = list.filter((r) => r.unlockedOn && !r.claimedOn)
  const waiting = list.filter((r) => !r.unlockedOn)
  const claimed = list.filter((r) => r.claimedOn)

  return (
    <>
      <Panel hero title="Real-life rewards">
        <p className="hint" style={{ margin: 0 }}>
          Set a real treat for a milestone. When you reach it, claim it and the cost is logged in your budget, so treats are planned, not impulse buys.
        </p>
      </Panel>

      {ready.length > 0 && (
        <Panel title="Ready to claim" className="cleared">
          <div className="field">
            <label>Log it under</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {state.money.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          {ready.map((r) => (
            <div key={r.id} className="cosmetic-row">
              <div className="cosmetic-text">
                <b>{r.name}</b>
                <div className="hint">
                  {realProgress(state, r).label} · {money(r.cost)}
                </div>
              </div>
              <button className="chip on" onClick={() => update((s) => claimRealReward(s, today, r.id, category))}>
                Claim
              </button>
            </div>
          ))}
        </Panel>
      )}

      {waiting.length > 0 && (
        <Panel title="Working toward">
          {waiting.map((r) => {
            const p = realProgress(state, r)
            const pct = p.target > 0 ? Math.min(1, p.current / p.target) : 0
            return (
              <div key={r.id} className="cosmetic-row">
                <div className="cosmetic-text">
                  <b>{r.name}</b>
                  <div className="hint">
                    {p.label} · {money(r.cost)}
                  </div>
                  <div className="bar" style={{ marginTop: 6 }}>
                    <span style={{ width: `${pct * 100}%` }} />
                  </div>
                </div>
                <button className="chip" onClick={() => update((s) => removeRealReward(s, r.id))} aria-label={`Remove ${r.name}`}>
                  Remove
                </button>
              </div>
            )
          })}
        </Panel>
      )}

      <AddReward />

      {claimed.length > 0 && (
        <Panel title="Claimed">
          {claimed.map((r) => (
            <div key={r.id} className="money-line">
              <span>{r.name}</span>
              <span className="mono hint">
                {money(r.cost)} · {r.claimedOn}
              </span>
            </div>
          ))}
        </Panel>
      )}
    </>
  )
}

export function Shop() {
  const { state } = useGame()
  const [section, setSection] = useState<Section>('loot')
  const go = (s: Section) => {
    setSection(s)
    window.scrollTo(0, 0)
  }

  return (
    <div className="stack">
      <div className="topline">
        <span>SYSTEM // SHOP</span>
        <span style={{ color: GOLD }}>{state.gold.toLocaleString()} GOLD</span>
      </div>
      <div className="section-tabs" role="tablist">
        {SECTIONS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={section === id} className={`chip ${section === id ? 'on' : ''}`} onClick={() => go(id)}>
            {label}
          </button>
        ))}
      </div>
      <div key={section} className="stack">
        {section === 'loot' && <LootSection />}
        {section === 'looks' && <LooksSection />}
        {section === 'titles' && <TitlesSection />}
        {section === 'rewards' && <RewardsSection />}
      </div>
      <SysTag>Gold is earned by playing. Nothing here costs real money.</SysTag>
    </div>
  )
}

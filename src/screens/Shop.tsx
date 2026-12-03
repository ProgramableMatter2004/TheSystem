// The System Shop: spend Gold earned from quests on cosmetics.
import { Panel } from '../components/ui'
import { useGame } from '../state/GameContext'
import { buyItem, goldFor, updateSettings } from '../state/actions'
import { SHOP_ITEMS } from '../data/shop'

export function Shop() {
  const { state, update } = useGame()

  return (
    <div className="stack">
      <div className="topline">
        <span>SYSTEM // SHOP</span>
        <span style={{ color: 'var(--gold)' }}>{state.gold.toLocaleString()} GOLD</span>
      </div>

      {SHOP_ITEMS.map((item) => {
        const owned = state.owned.includes(item.id)
        const short = item.price - state.gold
        return (
          <Panel key={item.id} hero title={item.name} aside={owned ? 'Owned' : <span style={{ color: 'var(--gold)' }}>{item.price} Gold</span>}>
            <p style={{ marginTop: 0 }}>{item.description}</p>
            {owned ? (
              item.id === 'body-scan' && (
                <div className="chips">
                  <button className={`chip ${state.settings.homeView === 'radar' ? 'on' : ''}`} onClick={() => update((s) => updateSettings(s, { homeView: 'radar' }))}>
                    Show radar
                  </button>
                  <button className={`chip ${state.settings.homeView === 'body' ? 'on' : ''}`} onClick={() => update((s) => updateSettings(s, { homeView: 'body' }))}>
                    Show body scan
                  </button>
                </div>
              )
            ) : (
              <>
                <button className="btn block" disabled={short > 0} onClick={() => update((s) => updateSettings(buyItem(s, item.id), { homeView: 'body' }))}>
                  {short > 0 ? `Need ${short} more Gold` : `Buy for ${item.price} Gold`}
                </button>
              </>
            )}
          </Panel>
        )
      })}

      <Panel title="How to earn Gold">
        <p className="hint" style={{ margin: 0 }}>
          Every quest pays 1 Gold per 5 XP (a 20 XP quest pays {goldFor(20)}). Clearing every quest in a day pays a bonus of {goldFor(25) * 2}. More items, themes and loot
          arrive with the rewards update.
        </p>
      </Panel>
    </div>
  )
}

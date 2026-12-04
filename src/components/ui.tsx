// Small building blocks used across screens.
import type { CSSProperties, ReactNode } from 'react'
import type { Rank } from '../game/types'
import { RANK_COLORS } from '../game/rankColors'

/** A "System window": cut corners, a 1px glowing outline, dark glass inside. */
export function Panel({
  title,
  aside,
  children,
  hero = false,
  className = '',
  style,
}: {
  title?: ReactNode
  aside?: ReactNode // small readout on the right of the title
  children: ReactNode
  hero?: boolean // brighter gradient outline for the main panel
  className?: string
  style?: CSSProperties
}) {
  return (
    <section className={`panel ${hero ? 'hero' : ''} ${className}`} style={style}>
      <div className="panel-inner">
        {(title || aside) && (
          <div className="panel-title">
            {title && <h2>{title}</h2>}
            {aside && <span className="mono hint" style={{ fontSize: '0.7rem' }}>{aside}</span>}
          </div>
        )}
        {children}
      </div>
    </section>
  )
}

export function Bar({ value, color }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100
  return (
    <div className="bar" style={color ? { background: `color-mix(in srgb, ${color} 15%, transparent)` } : undefined}>
      <span style={{ width: `${pct}%`, background: color, boxShadow: color ? `0 0 6px ${color}` : undefined }} />
    </div>
  )
}

/** XP bar drawn as 20 small segments, like a game HUD. */
export function Segments({ value }: { value: number }) {
  const lit = Math.round(Math.max(0, Math.min(1, value)) * 20)
  return (
    <div className="segments" aria-hidden="true">
      {Array.from({ length: 20 }, (_, i) => (
        <span key={i} className={i < lit ? 'lit' : ''} />
      ))}
    </div>
  )
}

/** Rank readout box. */
export function RankBadge({ rank, size = 'md' }: { rank: Rank; size?: 'md' | 'xl' }) {
  const c = RANK_COLORS[rank]
  const xl = size === 'xl'
  return (
    <div
      className="rank-badge"
      role="img"
      aria-label={`Rank ${rank}`}
      style={{ ['--rc' as string]: c, borderColor: c, boxShadow: `0 0 18px color-mix(in srgb, ${c} 35%, transparent) inset`, padding: xl ? '14px 28px' : undefined }}
    >
      <span className="mono">RANK</span>
      <b style={{ color: c, textShadow: `0 0 12px ${c}`, fontSize: xl ? '4rem' : undefined }}>{rank}</b>
    </div>
  )
}

/** "[ SYSTEM ]" style tag. */
export function SysTag({ children }: { children: ReactNode }) {
  return <div className="sys-tag">[ {children} ]</div>
}

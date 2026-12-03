// Small building blocks used across screens.
import type { CSSProperties, ReactNode } from 'react'
import type { Rank } from '../game/types'
import { RANK_COLORS } from '../game/rankColors'

export function Panel({ title, children, style, className = '' }: { title?: ReactNode; children: ReactNode; style?: CSSProperties; className?: string }) {
  return (
    <section className={`panel ${className}`} style={style}>
      {title && (
        <div className="panel-title">
          <h2>{title}</h2>
        </div>
      )}
      {children}
    </section>
  )
}

export function Bar({ value, color }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100
  return (
    <div className="bar">
      <span style={{ width: `${pct}%`, background: color, boxShadow: color ? `0 0 10px ${color}` : undefined }} />
    </div>
  )
}

/** Hexagonal rank badge. */
export function RankBadge({ rank, size = 54 }: { rank: Rank; size?: number }) {
  const c = RANK_COLORS[rank]
  return (
    <svg width={size} height={size} style={{ flex: "none" }} viewBox="0 0 60 60" aria-label={`Rank ${rank}`} role="img">
      <polygon points="30,3 54,16 54,44 30,57 6,44 6,16" fill="rgba(4,10,20,0.85)" stroke={c} strokeWidth="2.5" style={{ filter: `drop-shadow(0 0 5px ${c})` }} />
      <polygon points="30,10 48,20 48,40 30,50 12,40 12,20" fill="none" stroke={c} strokeOpacity="0.35" strokeWidth="1" />
      <text x="30" y="38" textAnchor="middle" fontFamily="Orbitron" fontWeight="900" fontSize="22" fill={c}>
        {rank}
      </text>
    </svg>
  )
}

/** "[ SYSTEM ]" style heading tag. */
export function SysTag({ children }: { children: ReactNode }) {
  return <div className="sys-tag">[ {children} ]</div>
}

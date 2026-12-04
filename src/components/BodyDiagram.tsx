// The Player's body diagram. Each region glows in its stat's color,
// brighter as that stat levels up. The outer aura grows with rank.
import type { Rank, StatKey } from '../game/types'
import { RANK_ORDER, statLevelFromXp } from '../game/progression'
import { RANK_COLORS } from '../game/rankColors'

/** Stat level -> glow strength. Dim at first, full glow around stat level 25. */
function glow(xp: number): number {
  const level = statLevelFromXp(xp).level
  return 0.18 + 0.82 * Math.min(1, (level - 1) / 24)
}

export function BodyDiagram({ statXp, rank }: { statXp: Record<StatKey, number>; rank: Rank }) {
  const g = (k: StatKey) => glow(statXp[k])
  const rankStep = RANK_ORDER.indexOf(rank) // 0 (E) .. 5 (S)
  const aura = RANK_COLORS[rank]
  const outline = { stroke: 'var(--glow)', strokeWidth: 1.4, strokeOpacity: 0.9 }

  return (
    <svg viewBox="0 0 200 340" className="body-diagram" role="img" aria-label="Body diagram showing stat levels">
      <defs>
        <linearGradient id="mind" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--stat-int)" stopOpacity={g('INT')} />
          <stop offset="50%" stopColor="var(--stat-spr)" stopOpacity={g('SPR')} />
          <stop offset="100%" stopColor="var(--stat-cha)" stopOpacity={g('CHA')} />
        </linearGradient>
        <radialGradient id="aura" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor={aura} stopOpacity={0.05 + rankStep * 0.05} />
          <stop offset="100%" stopColor={aura} stopOpacity="0" />
        </radialGradient>
        <filter id="soft-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Rank aura */}
      <ellipse cx="100" cy="160" rx="96" ry="165" fill="url(#aura)" className="aura" />

      {/* Life platform: DIS (left half) and WLT (right half) */}
      <g filter="url(#soft-glow)">
        <path d="M30,326 A70,11 0 0,1 100,315 L100,337 A70,11 0 0,1 30,326 Z" fill="var(--stat-dis)" fillOpacity={g('DIS') * 0.7} />
        <path d="M170,326 A70,11 0 0,0 100,315 L100,337 A70,11 0 0,0 170,326 Z" fill="var(--stat-wlt)" fillOpacity={g('WLT') * 0.7} />
        <ellipse cx="100" cy="326" rx="70" ry="11" fill="none" {...outline} strokeOpacity="0.6" />
      </g>

      <g filter="url(#soft-glow)" strokeLinejoin="round">
        {/* Legs: END */}
        <path d="M76,190 L98,190 L96,308 Q96,318 87,318 Q75,318 75,308 Z" fill="var(--stat-end)" fillOpacity={g('END')} {...outline} />
        <path d="M102,190 L124,190 L125,308 Q125,318 113,318 Q104,318 104,308 Z" fill="var(--stat-end)" fillOpacity={g('END')} {...outline} />

        {/* Arms: STR */}
        <path d="M58,82 Q45,86 42,102 L32,194 Q31,206 40,206 Q48,206 49,195 L62,120 Z" fill="var(--stat-str)" fillOpacity={g('STR')} {...outline} />
        <path d="M142,82 Q155,86 158,102 L168,194 Q169,206 160,206 Q152,206 151,195 L138,120 Z" fill="var(--stat-str)" fillOpacity={g('STR')} {...outline} />

        {/* Torso: STR (chest) */}
        <path d="M58,80 Q100,70 142,80 L137,140 Q131,168 126,192 L74,192 Q69,168 63,140 Z" fill="var(--stat-str)" fillOpacity={g('STR') * 0.55} {...outline} />
        <path d="M100,86 L100,180 M74,118 Q100,126 126,118" stroke="var(--glow)" strokeOpacity="0.25" fill="none" />

        {/* Heart: VIT */}
        <path d="M114,104 C114,98 106,97 106,104 C106,110 114,114 114,118 C114,114 122,110 122,104 C122,97 114,98 114,104 Z" fill="var(--stat-vit)" fillOpacity={0.35 + g('VIT') * 0.65} stroke="var(--stat-vit)" strokeWidth="1" className="heart" />

        {/* Neck and head: INT / SPR / CHA */}
        <rect x="92" y="62" width="16" height="14" fill="url(#mind)" {...outline} strokeOpacity="0.5" />
        <circle cx="100" cy="40" r="24" fill="url(#mind)" {...outline} />
        <circle cx="100" cy="40" r="31" fill="none" stroke="var(--stat-int)" strokeOpacity={g('INT') * 0.6} strokeDasharray="3 6" className="halo" />
      </g>
    </svg>
  )
}

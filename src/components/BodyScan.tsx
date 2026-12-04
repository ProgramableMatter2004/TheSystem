// "Body Scan": a holographic wireframe of the Player with each stat pinned to
// the part of the body it trains. A cosmetic home view bought in the System Shop.
import type { StatKey } from '../game/types'
import { STATS } from '../game/stats'

const OUTLINE = 'M178 72 L179 82 L210 92 L222 104 L226 140 L228 170 L226 200 L222 228 L222 246 L214 244 L212 226 L212 196 L210 170 L204 118 L204 150 L198 190 L204 212 L206 250 L200 290 L201 316 L194 346 L200 358 L178 358 L180 344 L182 310 L180 290 L176 246 L170 228 L164 246 L160 290 L158 310 L160 344 L162 358 L140 358 L146 346 L139 316 L140 290 L134 250 L136 212 L142 190 L136 150 L136 118 L130 170 L128 196 L128 226 L126 244 L118 246 L118 228 L114 200 L112 170 L114 140 L118 104 L130 92 L161 82 L162 72 Z'

/** Where each stat sits on the body, and where its label goes (left or right edge). */
const NODES: Array<{ k: StatKey; x: number; y: number; side: 'L' | 'R'; ly: number }> = [
  { k: 'INT', x: 157, y: 44, side: 'L', ly: 40 },
  { k: 'CHA', x: 170, y: 78, side: 'L', ly: 92 },
  { k: 'END', x: 148, y: 262, side: 'L', ly: 262 },
  { k: 'DIS', x: 148, y: 366, side: 'L', ly: 366 },
  { k: 'SPR', x: 183, y: 44, side: 'R', ly: 40 },
  { k: 'VIT', x: 182, y: 124, side: 'R', ly: 124 },
  { k: 'STR', x: 222, y: 150, side: 'R', ly: 178 },
  { k: 'WLT', x: 192, y: 366, side: 'R', ly: 366 },
]

interface Props {
  levels: Record<StatKey, number>
  onClick?: () => void
}

export function BodyScan({ levels, onClick }: Props) {
  const top = Math.max(5, ...NODES.map((n) => levels[n.k]))
  const label = NODES.map((n) => `${n.k} ${levels[n.k]}`).join(', ')

  return (
    <button className="radar" onClick={onClick} aria-label={`Body scan: ${label}. Open stat details.`}>
      <svg viewBox="0 0 340 390" aria-hidden="true">
        <defs>
          <clipPath id="body-clip">
            <path d={OUTLINE} />
            <circle cx="170" cy="46" r="22" />
          </clipPath>
          <pattern id="body-lines" width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M0 0.5H6" stroke="var(--glow)" strokeOpacity="0.22" />
          </pattern>
          <linearGradient id="scan-beam" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--glow)" stopOpacity="0" />
            <stop offset="100%" stopColor="var(--glow)" stopOpacity="0.55" />
          </linearGradient>
        </defs>

        {/* Platform */}
        <ellipse cx="170" cy="366" rx="86" ry="11" fill="none" stroke="var(--edge)" />
        <ellipse cx="170" cy="366" rx="58" ry="7" fill="none" stroke="var(--edge)" strokeDasharray="3 5" className="scan-ring" />

        {/* Body: hatched glass fill, a scan beam sweeping down, glowing outline */}
        <g clipPath="url(#body-clip)">
          <rect x="100" y="20" width="140" height="345" fill="var(--glow)" fillOpacity="0.06" />
          <rect x="100" y="20" width="140" height="345" fill="url(#body-lines)" />
          <rect x="100" y="0" width="140" height="40" fill="url(#scan-beam)" className="scan-beam" />
        </g>
        <g fill="none" stroke="var(--glow)" strokeLinejoin="round" strokeLinecap="round" className="scan-outline">
          <circle cx="170" cy="46" r="22" strokeWidth="1.4" />
          <path d={OUTLINE} strokeWidth="1.4" />
          {/* Muscle guide lines */}
          <path d="M170 96V214M142 116Q156 128 170 120Q184 128 198 116M158 150H182M158 170H182M158 190H182M152 250Q156 262 154 284M188 250Q184 262 186 284" strokeWidth="0.8" strokeOpacity="0.45" />
        </g>

        {/* Stat nodes, leader lines and labels */}
        {NODES.map((n) => {
          const color = STATS[n.k].color
          const strength = 0.25 + 0.75 * (levels[n.k] / top)
          const lx = n.side === 'L' ? 46 : 294
          return (
            <g key={n.k}>
              <polyline
                points={`${n.x},${n.y} ${n.side === 'L' ? n.x - 14 : n.x + 14},${n.ly} ${lx},${n.ly}`}
                fill="none"
                stroke={color}
                strokeOpacity="0.55"
                strokeWidth="0.8"
              />
              <circle cx={n.x} cy={n.y} r="10" fill={color} fillOpacity={0.12 + 0.25 * strength} />
              <circle cx={n.x} cy={n.y} r="3.5" fill={color} style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
              <text
                x={n.side === 'L' ? 4 : 336}
                y={n.ly + 4}
                textAnchor={n.side === 'L' ? 'start' : 'end'}
                fontFamily="JetBrains Mono"
                fontSize="12"
                fontWeight="600"
                fill={color}
              >
                {n.k} {levels[n.k]}
              </text>
            </g>
          )
        })}
      </svg>
    </button>
  )
}

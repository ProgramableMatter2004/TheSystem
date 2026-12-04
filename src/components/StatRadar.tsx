// Home screen centerpiece: the 8 stats as a glowing radar chart around the Player's level.
// A dashed outline shows the stat level the next rank gate needs, so you can see
// at a glance which stats are holding you back.
import type { StatKey } from '../game/types'
import { STATS } from '../game/stats'

/** Clockwise from the top. Body on the right, mind on the left, life at the bottom. */
const ORDER: StatKey[] = ['STR', 'END', 'VIT', 'WLT', 'DIS', 'CHA', 'SPR', 'INT']
const C = 170 // center of the 340×340 drawing
const R = 120 // radius of the outer ring

/** Point at `fraction` of the radius along stat axis `i`. */
function point(i: number, fraction: number): [number, number] {
  const angle = (Math.PI * 2 * i) / ORDER.length
  return [C + Math.sin(angle) * R * fraction, C - Math.cos(angle) * R * fraction]
}
const polygon = (fractions: number[]) => fractions.map((f, i) => point(i, f).map((n) => n.toFixed(1)).join(',')).join(' ')

interface Props {
  levels: Record<StatKey, number>
  level: number
  progress: number // 0..1 toward the next Player level
  gateStat: number | null // stat level the next rank needs, if any
  onClick?: () => void
}

export function StatRadar({ levels, level, progress, gateStat, onClick }: Props) {
  // The chart's scale: always leaves room above the highest stat and the next gate.
  const max = Math.max(5, gateStat ?? 0, ...ORDER.map((k) => levels[k])) * 1.15
  const values = ORDER.map((k) => Math.max(0.06, levels[k] / max))
  const label = ORDER.map((k) => `${k} ${levels[k]}`).join(', ')
  const arc = 2 * Math.PI * 30

  return (
    <button className="radar" onClick={onClick} aria-label={`Stats: ${label}. Open stat details.`}>
      <svg viewBox="-6 0 352 340" aria-hidden="true">
        <defs>
          <radialGradient id="radar-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--glow)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--glow)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r="158" fill="none" stroke="var(--edge)" strokeDasharray="2 6" className="radar-orbit" />
        {[1, 2 / 3, 1 / 3].map((f) => (
          <polygon key={f} points={polygon(ORDER.map(() => f))} fill="none" stroke="var(--edge)" strokeOpacity={0.4 + f * 0.4} />
        ))}
        {ORDER.map((_, i) => {
          const [x, y] = point(i, 1)
          return <line key={i} x1={C} y1={C} x2={x} y2={y} stroke="var(--edge)" strokeOpacity="0.4" />
        })}
        {gateStat && (
          <polygon points={polygon(ORDER.map(() => gateStat / max))} fill="none" stroke="var(--gold)" strokeOpacity="0.55" strokeDasharray="4 4" />
        )}
        <polygon points={polygon(values)} fill="var(--glow)" fillOpacity="0.16" stroke="var(--glow)" strokeWidth="1.5" className="radar-shape" />
        {ORDER.map((k, i) => {
          const [x, y] = point(i, values[i])
          return <circle key={k} cx={x} cy={y} r="3.5" fill={STATS[k].color} />
        })}

        <circle cx={C} cy={C} r="38" fill="url(#radar-core)" />
        <circle cx={C} cy={C} r="30" fill="var(--bg)" stroke="var(--edge)" />
        <circle
          cx={C}
          cy={C}
          r="30"
          fill="none"
          stroke="var(--glow)"
          strokeWidth="2.5"
          strokeDasharray={`${(arc * progress).toFixed(1)} ${arc.toFixed(1)}`}
          transform={`rotate(-90 ${C} ${C})`}
        />
        <text x={C} y={C - 5} textAnchor="middle" fontFamily="JetBrains Mono" fontSize="8" letterSpacing="2" fill="var(--accent-text)">
          LEVEL
        </text>
        <text x={C} y={C + 15} textAnchor="middle" fontFamily="Exo 2" fontSize="20" fontWeight="700" fill="var(--text-strong)">
          {String(level).padStart(2, '0')}
        </text>

        <g fontFamily="JetBrains Mono" fontSize="12" fontWeight="600" textAnchor="middle">
          {ORDER.map((k, i) => {
            const [x, y] = point(i, 1.22)
            return (
              <text key={k} x={x} y={y + 4} fill={STATS[k].color}>
                {k} {levels[k]}
              </text>
            )
          })}
        </g>
      </svg>
    </button>
  )
}

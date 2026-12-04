// Small pieces shared by the Body and Fuel screens.
import { useEffect, useRef, useState } from 'react'
import { useGame } from '../../state/GameContext'

export const STR = 'var(--stat-str)'
export const END = 'var(--stat-end)'
export const VIT = 'var(--stat-vit)'
export const WLT = 'var(--stat-wlt)'

/** A small number box for tight rows (sets, reps, macros). Blank instead of 0 while typing. */
export function Mini({ value, onChange, label, step = 1, width }: { value: number; onChange: (n: number) => void; label: string; step?: number; width?: number }) {
  return (
    <input
      className="mini"
      type="number"
      inputMode="decimal"
      step={step}
      min={0}
      aria-label={label}
      placeholder={label}
      style={width ? { width } : undefined}
      value={Number.isFinite(value) && value !== 0 ? value : ''}
      onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
    />
  )
}

/** Shows "+25 XP" for a moment whenever total XP goes up while this screen is open. */
export function XpToast() {
  const { state } = useGame()
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)
  const last = useRef(state.totalXp)
  useEffect(() => {
    const gained = state.totalXp - last.current
    last.current = state.totalXp
    if (gained > 0) setToast({ id: Date.now(), text: `+${gained} XP` })
  }, [state.totalXp])
  if (!toast) return null
  return (
    <div key={toast.id} className="toast" onAnimationEnd={() => setToast(null)}>
      {toast.text}
    </div>
  )
}

/** Horizontal section chips at the top of a tab (same look as the Money tab). */
export function SectionTabs<T extends string>({ sections, value, onChange }: { sections: Array<[T, string]>; value: T; onChange: (s: T) => void }) {
  return (
    <div className="section-tabs" role="tablist">
      {sections.map(([id, label]) => (
        <button key={id} role="tab" aria-selected={value === id} className={`chip ${value === id ? 'on' : ''}`} onClick={() => onChange(id)}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** A tiny line chart (weight trend, sleep hours). Points are drawn left to right, oldest first. */
export function Spark({ points, color, height = 70, goal }: { points: number[]; color: string; height?: number; goal?: number }) {
  if (points.length < 2) return null
  const all = goal ? [...points, goal] : points
  const min = Math.min(...all)
  const max = Math.max(...all)
  const span = max - min || 1
  const w = 300
  const y = (v: number) => 6 + (1 - (v - min) / span) * (height - 12)
  const d = points.map((v, i) => `${i ? 'L' : 'M'}${((i / (points.length - 1)) * w).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="spark" preserveAspectRatio="none" aria-hidden="true">
      {goal && <line x1="0" x2={w} y1={y(goal)} y2={y(goal)} stroke="var(--ok)" strokeDasharray="4 4" strokeWidth="1" opacity="0.7" />}
      <path d={d} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
    </svg>
  )
}

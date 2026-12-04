// Small pieces shared by the Money screens.
import type { ReactNode } from 'react'

/** A number box that can be cleared while typing. Shows blank instead of 0. */
export function NumField({
  label,
  value,
  onChange,
  step = 0.01,
  suffix,
  placeholder = '0',
}: {
  label: ReactNode
  value: number
  onChange: (n: number) => void
  step?: number
  suffix?: string
  placeholder?: string
}) {
  return (
    <div className="field">
      <label>
        {label}
        {suffix && <span style={{ textTransform: 'none' }}> ({suffix})</span>}
      </label>
      <input
        type="number"
        inputMode="decimal"
        step={step}
        min={0}
        value={Number.isFinite(value) && value !== 0 ? value : ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
      />
    </div>
  )
}

export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (d: string) => void }) {
  return (
    <div className="field">
      <label>{label}</label>
      <input type="date" value={value} onChange={(e) => e.target.value && onChange(e.target.value)} />
    </div>
  )
}

/** A label on the left, a value on the right. */
export function Line({ label, value, strong, color, sub }: { label: ReactNode; value: ReactNode; strong?: boolean; color?: string; sub?: boolean }) {
  return (
    <div className={`money-line ${strong ? 'strong' : ''} ${sub ? 'sub' : ''}`}>
      <span>{label}</span>
      <span className="mono" style={color ? { color } : undefined}>
        {value}
      </span>
    </div>
  )
}

/** A tappable list row with an action button on the right. */
export function Row({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="money-row">
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
      {action}
    </div>
  )
}

export const WLT = 'var(--stat-wlt)'

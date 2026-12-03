// The profile questions. Used by Awakening (one section per step) and by Settings (all at once).
import { useState } from 'react'
import type { Profile } from '../game/types'
import { US_STATES } from '../data/usStates'
import type { Section } from '../game/profile'
import { grossPerPaycheck, suggestMacros, type Activity } from '../game/macros'


interface Props {
  profile: Profile
  onChange: (p: Profile) => void
  sections: Section[]
}

/** A number box that lets you clear it while typing. */
function NumberField({ label, value, onChange, step = 1, suffix }: { label: string; value: number; onChange: (n: number) => void; step?: number; suffix?: string }) {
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
        placeholder="0"
        onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
      />
    </div>
  )
}

export function ProfileForm({ profile: p, onChange, sections }: Props) {
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => onChange({ ...p, [key]: value })
  const feet = Math.floor(p.heightIn / 12)
  const inches = p.heightIn % 12

  // Only used to *suggest* macros. Not saved.
  const [sex, setSex] = useState<'male' | 'female'>('male')
  const [activity, setActivity] = useState<Activity>('moderate')
  const suggest = () => {
    const s = suggestMacros({ sex, activity, age: p.age, heightIn: p.heightIn, weightLb: p.weightLb, goalWeightLb: p.goalWeightLb })
    onChange({ ...p, macros: { calories: s.calories, protein: s.protein, carbs: s.carbs, fat: s.fat } })
  }
  const gross = grossPerPaycheck(p)

  return (
    <div>
      {sections.includes('body') && (
        <div>
          <div className="field">
            <label>What should the System call you?</label>
            <input value={p.name} onChange={(e) => set('name', e.target.value)} placeholder="Player" autoComplete="nickname" />
          </div>
          <NumberField label="Age" value={p.age} onChange={(n) => set('age', n)} />
          <div className="row">
            <NumberField label="Height" suffix="ft" value={feet} onChange={(n) => set('heightIn', n * 12 + inches)} />
            <NumberField label="&nbsp;" suffix="in" value={inches} onChange={(n) => set('heightIn', feet * 12 + Math.min(11, n))} />
          </div>
          <div className="row">
            <NumberField label="Weight" suffix="lb" step={0.1} value={p.weightLb} onChange={(n) => set('weightLb', n)} />
            <NumberField label="Goal weight" suffix="lb" step={0.1} value={p.goalWeightLb} onChange={(n) => set('goalWeightLb', n)} />
          </div>
        </div>
      )}

      {sections.includes('money') && (
        <div>
          <div className="field">
            <label>Pay type</label>
            <div className="chips">
              {(['hourly', 'salary'] as const).map((t) => (
                <button key={t} type="button" className={`chip ${p.payType === t ? 'on' : ''}`} onClick={() => set('payType', t)}>
                  {t === 'hourly' ? 'Hourly' : 'Salary'}
                </button>
              ))}
            </div>
          </div>
          {p.payType === 'hourly' ? (
            <div className="row">
              <NumberField label="Hourly wage" suffix="$" step={0.01} value={p.hourlyWage} onChange={(n) => set('hourlyWage', n)} />
              <NumberField label="Hours / week" value={p.hoursPerWeek} onChange={(n) => set('hoursPerWeek', n)} />
            </div>
          ) : (
            <NumberField label="Yearly salary" suffix="$" value={p.salary} onChange={(n) => set('salary', n)} />
          )}
          <div className="field">
            <label>Pay schedule</label>
            <select value={p.paySchedule} onChange={(e) => set('paySchedule', e.target.value as Profile['paySchedule'])}>
              <option value="weekly">Weekly</option>
              <option value="biweekly">Every 2 weeks</option>
              <option value="semimonthly">Twice a month</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div className="field">
            <label>State (for tax estimates)</label>
            <select value={p.state} onChange={(e) => set('state', e.target.value)}>
              {US_STATES.map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <NumberField label="Savings goal" suffix="$" value={p.savingsGoal} onChange={(n) => set('savingsGoal', n)} />
          {gross > 0 && (
            <p className="hint">
              About <b style={{ color: 'var(--stat-wlt)' }}>${gross.toFixed(2)}</b> per paycheck before taxes. Full take-home
              estimates with taxes arrive with the Money update.
            </p>
          )}
        </div>
      )}

      {sections.includes('fuel') && (
        <div>
          <p className="hint" style={{ marginTop: 0 }}>
            Daily targets. Type your own, or let the System suggest some from your body and goal.
          </p>
          <div className="row">
            <div className="field">
              <label>Estimate for</label>
              <select value={sex} onChange={(e) => setSex(e.target.value as 'male' | 'female')}>
                <option value="male">Male body</option>
                <option value="female">Female body</option>
              </select>
            </div>
            <div className="field">
              <label>Activity</label>
              <select value={activity} onChange={(e) => setActivity(e.target.value as Activity)}>
                <option value="light">Light</option>
                <option value="moderate">Moderate</option>
                <option value="active">Very active</option>
              </select>
            </div>
          </div>
          <button type="button" className="btn ghost block" onClick={suggest} style={{ marginBottom: 14 }}>
            Suggest from my goal
          </button>
          <div className="row">
            <NumberField label="Calories" value={p.macros.calories} onChange={(n) => set('macros', { ...p.macros, calories: n })} />
            <NumberField label="Protein" suffix="g" value={p.macros.protein} onChange={(n) => set('macros', { ...p.macros, protein: n })} />
          </div>
          <div className="row">
            <NumberField label="Carbs" suffix="g" value={p.macros.carbs} onChange={(n) => set('macros', { ...p.macros, carbs: n })} />
            <NumberField label="Fat" suffix="g" value={p.macros.fat} onChange={(n) => set('macros', { ...p.macros, fat: n })} />
          </div>
        </div>
      )}
    </div>
  )
}

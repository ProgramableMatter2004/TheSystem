// Body stats: weigh-ins, body fat, measurements, the weight trend and progress photos.
import { useEffect, useRef, useState } from 'react'
import { Bar, Panel } from '../../components/ui'
import { useGame } from '../../state/GameContext'
import { addPhoto, BODY_XP, logBody, removeBodyLog, removePhoto, resetStartWeight } from '../../state/bodyActions'
import { deletePhoto, getPhoto, putPhoto, shrinkImage } from '../../state/photos'
import { goalProgress, latest, weightSeries } from '../../game/body'
import { newId, shortDate } from '../../game/money'
import type { MeasureKey, ProgressPhoto } from '../../game/types'
import { DateField, Line, NumField } from '../money/shared'
import { Spark, VIT } from './shared'

const MEASURES: Array<[MeasureKey, string]> = [
  ['chest', 'Chest'],
  ['waist', 'Waist'],
  ['hips', 'Hips'],
  ['arms', 'Arms'],
  ['thighs', 'Thighs'],
  ['neck', 'Neck'],
]

function WeighIn() {
  const { state, today, update } = useGame()
  const [date, setDate] = useState(today)
  const [weight, setWeight] = useState(0)
  const [bodyFat, setBodyFat] = useState(0)
  const [showMeasures, setShowMeasures] = useState(false)
  const [measures, setMeasures] = useState<Partial<Record<MeasureKey, number>>>({})
  const any = weight > 0 || bodyFat > 0 || Object.values(measures).some((v) => v && v > 0)
  const save = () => {
    update((s) => logBody(s, today, { date, weight, bodyFat, measures }))
    setWeight(0)
    setBodyFat(0)
    setMeasures({})
    setShowMeasures(false)
  }
  const last = latest(state.body.logs, (l) => l.weight)
  return (
    <Panel title="Log body stats" aside={last ? `LAST ${last.value} LB` : undefined}>
      <div className="row">
        <NumField label="Weight" suffix="lb" step={0.1} value={weight} onChange={setWeight} />
        <NumField label="Body fat" suffix="%" step={0.1} value={bodyFat} onChange={setBodyFat} />
      </div>
      <DateField label="Date" value={date} onChange={setDate} />
      {showMeasures ? (
        <div className="grid-2">
          {MEASURES.map(([k, label]) => (
            <NumField key={k} label={label} suffix="in" step={0.1} value={measures[k] ?? 0} onChange={(n) => setMeasures({ ...measures, [k]: n })} />
          ))}
        </div>
      ) : (
        <button className="link-btn" style={{ marginTop: -6, marginBottom: 10 }} onClick={() => setShowMeasures(true)}>
          + MEASUREMENTS
        </button>
      )}
      <button className="btn block" disabled={!any} onClick={save}>
        Save
      </button>
      <p className="hint" style={{ marginBottom: 0 }}>
        Weigh-in +{BODY_XP.weighIn} VIT a day, measurements +{BODY_XP.measure} VIT a week, and +{BODY_XP.goalStep} VIT at every 25% of the way to your goal.
      </p>
    </Panel>
  )
}

function Progress() {
  const { state, today, update } = useGame()
  const p = state.profile!
  const series = weightSeries(state.body.logs, 90, today)
  const cur = latest(state.body.logs, (l) => l.weight)
  const fat = latest(state.body.logs, (l) => l.bodyFat)
  const start = state.body.startWeight || p.weightLb
  const progress = goalProgress(start, cur?.value ?? p.weightLb, p.goalWeightLb)
  const change = cur ? Math.round((cur.value - start) * 10) / 10 : 0
  const latestMeasures = MEASURES.map(([k, label]) => [label, latest(state.body.logs, (l) => l.measures[k])] as const).filter(([, v]) => v)

  return (
    <Panel hero title="Progress" aside={`GOAL ${p.goalWeightLb} LB`}>
      <div className="big-money" style={{ color: VIT }}>
        {cur ? `${cur.value} lb` : `${p.weightLb} lb`}
      </div>
      <span className="hint">
        {cur ? `${change > 0 ? '+' : ''}${change} lb since you started at ${start}` : 'Log a weigh-in to start your trend.'}
        {fat ? ` · ${fat.value}% body fat` : ''}
      </span>
      <div style={{ margin: '12px 0 4px' }}>
        <Bar value={progress} color={VIT} />
      </div>
      <span className="mono hint" style={{ fontSize: '0.7rem' }}>{Math.round(progress * 100)}% TO GOAL</span>
      {series.length >= 2 && (
        <div style={{ marginTop: 10 }}>
          <Spark points={series.map((x) => x.value)} color={VIT} goal={p.goalWeightLb} />
          <div className="money-line" style={{ border: 0 }}>
            <span className="hint">{shortDate(series[0].date)}</span>
            <span className="hint">90 days · dashed line = goal</span>
          </div>
        </div>
      )}
      {latestMeasures.length > 0 && (
        <div style={{ marginTop: 6 }}>
          {latestMeasures.map(([label, v]) => (
            <Line key={label} sub label={label} value={`${v!.value} in · ${shortDate(v!.date)}`} />
          ))}
        </div>
      )}
      {start !== p.weightLb && (
        <button className="link-btn" onClick={() => update(resetStartWeight)}>
          RESTART PROGRESS FROM TODAY'S WEIGHT
        </button>
      )}
    </Panel>
  )
}

/** One photo thumbnail, loaded from the phone's photo store. */
function PhotoThumb({ photo, onOpen }: { photo: ProgressPhoto; onOpen: (url: string) => void }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let made: string | null = null
    getPhoto(photo.id)
      .then((b) => {
        if (b) {
          made = URL.createObjectURL(b)
          setUrl(made)
        }
      })
      .catch(() => {})
    return () => {
      if (made) URL.revokeObjectURL(made)
    }
  }, [photo.id])
  return (
    <button className="photo" onClick={() => url && onOpen(url)} aria-label={`Photo from ${shortDate(photo.date)}`}>
      {url ? <img src={url} alt="" /> : <span className="hint">…</span>}
      <span className="mono">{shortDate(photo.date)}</span>
    </button>
  )
}

function Photos() {
  const { state, today, update } = useGame()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [viewing, setViewing] = useState<{ id: string; url: string } | null>(null)
  const photos = [...state.body.photos].sort((a, b) => b.date.localeCompare(a.date))

  const add = async (file: File) => {
    setBusy(true)
    setError('')
    try {
      const blob = await shrinkImage(file)
      const id = newId('photo')
      await putPhoto(id, blob)
      update((s) => addPhoto(s, today, { id, date: today, note: '' }))
    } catch {
      setError('That photo could not be saved.')
    }
    setBusy(false)
  }

  const remove = async (id: string) => {
    await deletePhoto(id).catch(() => {})
    update((s) => removePhoto(s, id))
    setViewing(null)
  }

  return (
    <Panel title="Progress photos" aside={`${photos.length}`}>
      {photos.length > 0 && (
        <div className="photo-grid">
          {photos.map((p) => (
            <PhotoThumb key={p.id} photo={p} onOpen={(url) => setViewing({ id: p.id, url })} />
          ))}
        </div>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) add(f)
          e.target.value = ''
        }}
      />
      <button className="btn ghost block" style={{ marginTop: photos.length ? 12 : 0 }} disabled={busy} onClick={() => input.current?.click()}>
        {busy ? 'Saving…' : 'Add a photo'}
      </button>
      {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
      <p className="hint" style={{ marginBottom: 0 }}>
        Photos stay on this phone only (and in your backup file). Same spot, same light, once a week works best. +{BODY_XP.photo} VIT a week.
      </p>
      {viewing && (
        <div className="overlay" onClick={() => setViewing(null)}>
          <div className="photo-view" onClick={(e) => e.stopPropagation()}>
            <img src={viewing.url} alt="Progress photo" />
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn ghost" onClick={() => setViewing(null)}>
                Close
              </button>
              <button className="btn danger" onClick={() => remove(viewing.id)}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </Panel>
  )
}

function Log() {
  const { state, update } = useGame()
  const logs = [...state.body.logs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12)
  if (logs.length === 0) return null
  return (
    <Panel title="Recent entries">
      {logs.map((l) => (
        <div key={l.date} className="money-row">
          <div style={{ flex: 1 }}>
            <span className="mono">{shortDate(l.date)}</span>{' '}
            <span className="hint">
              {[l.weight ? `${l.weight} lb` : '', l.bodyFat ? `${l.bodyFat}%` : '', Object.keys(l.measures).length ? `${Object.keys(l.measures).length} measurements` : '']
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
          <button className="chip" aria-label="Delete entry" onClick={() => update((s) => removeBodyLog(s, l.date))}>
            ✕
          </button>
        </div>
      ))}
    </Panel>
  )
}

export function PhysiqueTab() {
  return (
    <div className="stack">
      <Progress />
      <WeighIn />
      <Photos />
      <Log />
    </div>
  )
}

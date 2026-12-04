// The "System alerts" window on STATUS: reminders that are due right now.
// Re-checks every minute while the app is open, so a reminder appears when its time comes.
import { useEffect, useState } from 'react'
import { Panel } from './ui'
import { useGame } from '../state/GameContext'
import { dueAlerts, type AlertGo } from '../game/reminders'
import { dismissAlert, markBackup } from '../state/reminderActions'
import { saveBackup } from '../state/backup'

const GO_LABEL: Record<AlertGo, string> = {
  quests: 'Open quests',
  habits: 'Open habits',
  journal: 'Write',
  money: 'Open money',
  body: 'Open body',
  backup: 'Back up now',
}

export function Alerts({ goTo }: { goTo: (where: Exclude<AlertGo, 'backup'>) => void }) {
  const { state, today, update } = useGame()
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(t)
  }, [])
  const alerts = dueAlerts(state, now)
  if (!alerts.length) return null

  const act = async (go: AlertGo) => {
    if (go !== 'backup') return goTo(go)
    if (await saveBackup(state)) update((s) => markBackup(s, today))
  }

  return (
    <Panel title="System alerts" aside={`${alerts.length} DUE`} className="alerts-panel">
      {alerts.map((a) => (
        <div key={a.id} className={`alert-item ${a.warn ? 'warn' : ''}`}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="alert-item-title">{a.title}</div>
            <span className="hint">{a.detail}</span>
          </div>
          {a.go && (
            <button className="chip on" onClick={() => act(a.go!)}>
              {GO_LABEL[a.go]}
            </button>
          )}
          <button className="chip" aria-label={`Dismiss ${a.title} for today`} onClick={() => update((s) => dismissAlert(s, today, a.id))}>
            ✕
          </button>
        </div>
      ))}
    </Panel>
  )
}

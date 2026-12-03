// First launch. The System "detects" a new Player and walks them through setup.
import { useEffect, useState } from 'react'
import { Panel, SysTag } from '../components/ui'
import { ProfileForm } from '../components/ProfileForm'
import { blankProfile, missing, type Section } from '../game/profile'
import { useGame } from '../state/GameContext'
import { completeAwakening } from '../state/actions'
import { requestPersistentStorage } from '../state/storage'

const STEPS: Array<{ title: string; intro: string; section?: Section }> = [
  { title: 'Player detected', intro: '' },
  { title: 'Body scan', intro: 'The System needs your baseline to scale your quests.', section: 'body' },
  { title: 'Resources', intro: 'Your income is tracked by hand and never leaves this phone.', section: 'money' },
  { title: 'Fuel', intro: 'Set your daily nutrition targets.', section: 'fuel' },
  { title: 'Awakening', intro: '' },
]

/** Types text out one letter at a time, like a System message. */
function Typewriter({ text }: { text: string }) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    setShown(0)
    const id = window.setInterval(() => setShown((n) => (n >= text.length ? (window.clearInterval(id), n) : n + 1)), 28)
    return () => window.clearInterval(id)
  }, [text])
  return <span>{text.slice(0, shown)}<span className="caret">▌</span></span>
}

export function Awakening() {
  const { update, today } = useGame()
  const [step, setStep] = useState(0)
  const [profile, setProfile] = useState(blankProfile)
  const [tried, setTried] = useState(false)
  const current = STEPS[step]
  const gaps = current.section ? missing(profile, current.section) : []

  const next = () => {
    if (gaps.length) return setTried(true)
    setTried(false)
    setStep((s) => s + 1)
    window.scrollTo(0, 0)
  }
  const finish = () => {
    requestPersistentStorage()
    update((s) => completeAwakening(s, { ...profile, name: profile.name.trim() }, today))
  }

  return (
    <div className="app awakening">
      <div className="stack">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <SysTag>System</SysTag>
          <span className="hint">
            {step + 1} / {STEPS.length}
          </span>
        </div>

        {step === 0 && (
          <Panel key="intro" title="Notice">
            <p className="display" style={{ fontSize: '0.95rem', lineHeight: 1.7, minHeight: '7em' }}>
              <Typewriter text="A new Player has been detected. You have been granted access to the System. Complete registration to awaken." />
            </p>
            <p className="hint">
              Everything you enter stays on this phone. No accounts, no ads, nothing uploaded.
            </p>
            <button className="btn block" onClick={next}>
              Accept
            </button>
          </Panel>
        )}

        {current.section && (
          <Panel key={current.section} title={current.title}>
            <p className="hint" style={{ marginTop: 0 }}>
              {current.intro}
            </p>
            <ProfileForm profile={profile} onChange={setProfile} sections={[current.section]} />
            {tried && gaps.length > 0 && <p style={{ color: 'var(--danger)' }}>Still needed: {gaps.join(', ')}.</p>}
            <div className="row">
              <button className="btn ghost" onClick={() => setStep((s) => s - 1)}>
                Back
              </button>
              <button className="btn" onClick={next}>
                Next
              </button>
            </div>
          </Panel>
        )}

        {step === STEPS.length - 1 && (
          <Panel key="done" title="Registration complete">
            <p className="display" style={{ fontSize: '0.95rem', lineHeight: 1.7 }}>
              <Typewriter text={`Welcome, ${profile.name.trim() || 'Player'}. Your daily quests are waiting. Rank: E. Level: 1. Grow.`} />
            </p>
            <div className="row">
              <button className="btn ghost" onClick={() => setStep((s) => s - 1)}>
                Back
              </button>
              <button className="btn" onClick={finish}>
                Awaken
              </button>
            </div>
          </Panel>
        )}
      </div>
    </div>
  )
}

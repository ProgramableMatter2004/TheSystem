// Profile, quest settings, backup and reset.
import { useRef, useState } from 'react'
import { Panel } from '../components/ui'
import { ProfileForm } from '../components/ProfileForm'
import { missing } from '../game/profile'
import { useGame } from '../state/GameContext'
import { newGame, updateProfile, updateSettings } from '../state/actions'
import { backupFile, migrate } from '../state/storage'
import { exportPhotos, importPhotos } from '../state/photos'

export function Settings() {
  const { state, update, replace, previewAscension, setPreviewAscension } = useGame()
  const [draft, setDraft] = useState(state.profile!)
  const [saved, setSaved] = useState(false)
  const [message, setMessage] = useState('')
  const [confirmReset, setConfirmReset] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const gaps = [...missing(draft, 'body'), ...missing(draft, 'money'), ...missing(draft, 'fuel')]

  const saveProfile = () => {
    if (gaps.length) return
    update((s) => updateProfile(s, draft))
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const exportBackup = async () => {
    const file = backupFile(state, await exportPhotos(state.body.photos.map((p) => p.id)))
    // On iPhone, the share sheet lets you "Save to Files". Elsewhere, download it.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'The System backup' })
        return
      } catch {
        // Cancelled: fall through to download.
      }
    }
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    a.click()
    URL.revokeObjectURL(url)
  }

  const importBackup = async (file: File) => {
    try {
      const raw = JSON.parse(await file.text())
      const data = migrate({ ...raw })
      await importPhotos(raw?.photoData)
      replace(data)
      setDraft(data.profile ?? draft)
      setMessage('Backup restored.')
    } catch {
      setMessage('That file is not a valid backup.')
    }
  }

  return (
    <div className="stack">
      <Panel title="Profile">
        <ProfileForm profile={draft} onChange={setDraft} sections={['body', 'money', 'fuel']} />
        {gaps.length > 0 && <p style={{ color: 'var(--danger)' }}>Still needed: {gaps.join(', ')}.</p>}
        <button className="btn block" onClick={saveProfile} disabled={gaps.length > 0}>
          {saved ? 'Saved' : 'Save profile'}
        </button>
      </Panel>

      <Panel title="Quests">
        <div className="field">
          <label>Body &amp; life quests per day (mind quests match)</label>
          <div className="chips">
            {[3, 4, 5].map((n) => (
              <button key={n} className={`chip ${state.settings.questsPerDay === n ? 'on' : ''}`} onClick={() => update((s) => updateSettings(s, { questsPerDay: n }))}>
                {n} + {n}
              </button>
            ))}
          </div>
          <span className="hint">Takes effect at your next check-in.</span>
        </div>
        <div className="field">
          <label>Sick days per month before a warning</label>
          <div className="chips">
            {[3, 5, 7, 10].map((n) => (
              <button key={n} className={`chip ${state.settings.sickDayCap === n ? 'on' : ''}`} onClick={() => update((s) => updateSettings(s, { sickDayCap: n }))}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label>Feature unlocks</label>
          <div className="chips">
            <button className={`chip ${state.settings.unlockMode === 'all' ? 'on' : ''}`} onClick={() => update((s) => updateSettings(s, { unlockMode: 'all' }))}>
              Everything unlocked
            </button>
            <button className={`chip ${state.settings.unlockMode === 'gradual' ? 'on' : ''}`} onClick={() => update((s) => updateSettings(s, { unlockMode: 'gradual' }))}>
              Unlock as I level
            </button>
          </div>
          <span className="hint">The gradual path is for the public version. More features arrive in later updates.</span>
        </div>
      </Panel>

      <Panel title="Theme" aside={state.ascended ? 'Ascension earned' : 'System Blue'}>
        <p className="hint" style={{ marginTop: 0 }}>
          Themes, auras, frames, rank badges and level-up packs live in the Shop under Looks.
        </p>
        <p className="hint">
          {state.ascended
            ? 'You reached rank S and level 100. The violet Ascension theme is yours for good.'
            : 'Reach rank S and level 100 to earn Ascension: the whole System turns violet and black, permanently.'}
        </p>
        {!state.ascended && (
          <button className="btn ghost block" onClick={() => setPreviewAscension(!previewAscension)}>
            {previewAscension ? 'End preview' : 'Preview Ascension'}
          </button>
        )}
      </Panel>

      <Panel title="Backup">
        <p className="hint" style={{ marginTop: 0 }}>
          Your data lives only on this phone. Save a backup now and then, especially before deleting the app.
        </p>
        <div className="row">
          <button className="btn" onClick={exportBackup}>
            Save backup
          </button>
          <button className="btn ghost" onClick={() => fileInput.current?.click()}>
            Restore
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) importBackup(f)
            e.target.value = ''
          }}
        />
        {message && <p>{message}</p>}
      </Panel>

      <Panel title="Danger zone">
        <div className="field">
          <label>Type RESET to erase everything</label>
          <input value={confirmReset} onChange={(e) => setConfirmReset(e.target.value)} autoCapitalize="characters" />
        </div>
        <button className="btn danger block" disabled={confirmReset !== 'RESET'} onClick={() => replace(newGame())}>
          Erase all data
        </button>
      </Panel>

      <p className="hint" style={{ textAlign: 'center' }}>The System · v{__APP_VERSION__} · free, private, no ads</p>
    </div>
  )
}

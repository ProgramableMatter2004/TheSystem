import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Fonts are bundled with the app (not loaded from Google) so they work offline.
import '@fontsource/exo-2/latin-400.css'
import '@fontsource/exo-2/latin-600.css'
import '@fontsource/exo-2/latin-700.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-600.css'
import './theme.css'
import './app.css'
import './cosmetics.css'
import App from './App.tsx'
import { unlockAudio } from './state/sound'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// iPhone only plays sound after a tap: wake the audio engine on the first one.
window.addEventListener('pointerdown', unlockAudio, { once: true })

// The service worker caches the app so it opens with no internet.
// Only in the built app: during development it would cache stale files.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', async () => {
    try {
      // updateViaCache 'none': always check GitHub for a newer service worker.
      const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      // Home Screen apps can stay open for days, so check for updates whenever the app comes back.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {})
      })
    } catch {
      // Offline support is a bonus; the app still works without it.
    }
  })

  // When a new version has installed and taken over, reload once to show it.
  // (Only if an older version was running, so the very first visit doesn't reload.)
  const hadController = !!navigator.serviceWorker.controller
  let reloaded = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) return
    reloaded = true
    window.location.reload()
  })
}

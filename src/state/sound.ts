// Level-up sounds, made on the fly with the Web Audio API (no sound files to download).
// Each level-up pack has its own little tune. Volume is kept low on purpose.

let ctx: AudioContext | null = null

/** iPhone only allows sound after a tap, so the audio engine is woken up on the first touch. */
export function unlockAudio(): void {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    // No audio on this device: fine, it's only a nice extra.
  }
}

/** One soft note. `at` = seconds from now, `slide` = end pitch for a sweep. */
function tone(freq: number, at: number, length: number, type: OscillatorType = 'sine', volume = 0.08, slide?: number) {
  if (!ctx) return
  const t = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + length)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + length + 0.05)
}

export function playLevelSound(pack: string): void {
  unlockAudio()
  if (!ctx) return
  switch (pack) {
    case 'shatter': // bright falling sparkle
      ;[1568, 1319, 1175, 988, 1319, 1760].forEach((f, i) => tone(f, i * 0.06, 0.25, 'triangle', 0.05))
      break
    case 'surge': // deep rising sweep, then a held note
      tone(110, 0, 0.7, 'sawtooth', 0.035, 440)
      tone(440, 0.65, 0.6, 'sine', 0.07)
      tone(660, 0.65, 0.6, 'sine', 0.04)
      break
    case 'bloom': // gentle bell
      tone(523, 0, 1.2, 'sine', 0.07)
      tone(1046, 0, 0.8, 'sine', 0.025)
      tone(784, 0.25, 1.2, 'sine', 0.05)
      break
    default: // classic two-note chime
      tone(659, 0, 0.35, 'triangle', 0.08)
      tone(988, 0.16, 0.6, 'triangle', 0.08)
  }
}

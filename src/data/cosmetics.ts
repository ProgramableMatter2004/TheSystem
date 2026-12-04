// Everything the Player can wear: color themes and small cosmetics.
// Prices are in Gold. `price: null` means it can't be bought, only earned (see `earn`).
// The colors for each theme live in theme.css under [data-theme='<id>'].
import type { GameState } from '../game/types'
import { levelFromXp } from '../game/progression'

export type CosmeticSlot = 'theme' | 'aura' | 'frame' | 'badge' | 'levelFx'

export interface Cosmetic {
  id: string
  slot: CosmeticSlot
  name: string
  description: string
  /** Gold. null = earned only, never sold. 0 = free / default. */
  price: number | null
  /** For earned-only items: what it takes, and the check. */
  earn?: { label: string; check: (s: GameState) => boolean }
  /** Three colors for the little preview swatch: background, glow, accent. */
  swatch?: [string, string, string]
}

const level = (s: GameState) => levelFromXp(s.totalXp).level

export const THEMES: Cosmetic[] = [
  { id: 'blue', slot: 'theme', name: 'System Blue', description: 'The default. Near-black glass with electric-blue light.', price: 0, swatch: ['#020409', '#6fd0ff', '#7fd8ff'] },
  { id: 'crimson', slot: 'theme', name: 'Crimson Gate', description: 'Black iron and red light, like a gate about to open.', price: 900, swatch: ['#0a0204', '#ff4d5e', '#ff8a8a'] },
  { id: 'frost', slot: 'theme', name: 'Frost Monarch', description: 'Pale ice-blue on deep cold navy. Calm and sharp.', price: 900, swatch: ['#030812', '#bfe9ff', '#e2f6ff'] },
  { id: 'shadow', slot: 'theme', name: 'Shadow', description: 'Pure black and silver. Quiet, no color at all.', price: 900, swatch: ['#000000', '#b8bcc4', '#e6e8ec'] },
  { id: 'verdant', slot: 'theme', name: 'Verdant', description: 'Dark forest green with living, leafy light.', price: 900, swatch: ['#020904', '#5cf08a', '#a8f5b8'] },
  { id: 'golden', slot: 'theme', name: 'Golden Sovereign', description: 'Black and polished gold. Fit for someone who rules their budget.', price: 1200, swatch: ['#070502', '#ffc94d', '#ffe39a'] },
  { id: 'neon', slot: 'theme', name: 'Neon Arcade', description: 'Hot pink and cyan, like a late-night arcade cabinet.', price: 1200, swatch: ['#0a0212', '#ff4fd8', '#4ff0ff'] },
  { id: 'daybreak', slot: 'theme', name: 'Daybreak', description: 'A light theme for bright rooms and sunny mornings.', price: 900, swatch: ['#eef3f9', '#1f6fd1', '#0b3b75'] },
  {
    id: 'ascension',
    slot: 'theme',
    name: 'Ascension',
    description: 'Violet and black. The color of someone who finished the climb.',
    price: null,
    earn: { label: 'Reach rank S and level 100', check: (s) => s.ascended },
    swatch: ['#030106', '#c79bff', '#e2c9ff'],
  },
  {
    id: 'starfall',
    slot: 'theme',
    name: 'Starfall',
    description: 'Midnight navy with a slow fall of white-gold light.',
    price: null,
    earn: { label: 'Earn rank S', check: (s) => s.rank === 'S' },
    swatch: ['#02030d', '#ffe9b0', '#fff6dc'],
  },
  {
    id: 'eclipse',
    slot: 'theme',
    name: 'Eclipse',
    description: 'Black sun, burning orange edge.',
    price: null,
    earn: { label: 'Reach a 100-day best streak', check: (s) => s.bestStreak >= 100 },
    swatch: ['#050200', '#ff8a2a', '#ffc38a'],
  },
]

export const AURAS: Cosmetic[] = [
  { id: 'none', slot: 'aura', name: 'Rank glow', description: 'The standard glow. It gets brighter every rank.', price: 0 },
  { id: 'ember', slot: 'aura', name: 'Ember', description: 'A slow red-orange heat around your stats.', price: 300, swatch: ['#100402', '#ff7a3d', '#ffb27a'] },
  { id: 'tide', slot: 'aura', name: 'Tide', description: 'A calm teal swell that breathes in and out.', price: 300, swatch: ['#021010', '#3fe0d0', '#9ff5ec'] },
  { id: 'storm', slot: 'aura', name: 'Storm', description: 'White-blue static that flickers now and then.', price: 500, swatch: ['#02040c', '#cfe6ff', '#7fb8ff'] },
  { id: 'prism', slot: 'aura', name: 'Prism', description: 'Light that slowly cycles through every stat color.', price: 700, swatch: ['#06020a', '#ff86c4', '#5ff09a'] },
  {
    id: 'crown',
    slot: 'aura',
    name: 'Crown of Eight',
    description: 'Eight points of light, one for each stat. Earned, never sold.',
    price: null,
    earn: { label: 'Every stat at level 10', check: (s) => Object.values(s.statXp).every((xp) => xp >= 405) },
  },
]

export const FRAMES: Cosmetic[] = [
  { id: 'cut', slot: 'frame', name: 'Cut corners', description: 'The standard System window.', price: 0 },
  { id: 'double', slot: 'frame', name: 'Double line', description: 'A second thin outline inside every window.', price: 300 },
  { id: 'bracket', slot: 'frame', name: 'Targeting brackets', description: 'Bright corner brackets, like a scanner locking on.', price: 300 },
  { id: 'circuit', slot: 'frame', name: 'Circuit trace', description: 'A dashed trace runs along the top of each window.', price: 500 },
]

export const BADGES: Cosmetic[] = [
  { id: 'box', slot: 'badge', name: 'Readout', description: 'The standard square rank box.', price: 0 },
  { id: 'hex', slot: 'badge', name: 'Hex plate', description: 'Six-sided armor plate.', price: 300 },
  { id: 'shield', slot: 'badge', name: 'Crest', description: 'A shield-shaped crest.', price: 300 },
  { id: 'diamond', slot: 'badge', name: 'Diamond', description: 'Turned on its point, filled with rank color.', price: 400 },
  {
    id: 'veteran',
    slot: 'badge',
    name: 'Veteran',
    description: 'A notched plate for players who stayed. Earned, never sold.',
    price: null,
    earn: { label: 'Reach level 30', check: (s) => level(s) >= 30 },
  },
]

export const LEVEL_FX: Cosmetic[] = [
  { id: 'classic', slot: 'levelFx', name: 'Classic', description: 'An expanding ring and a two-note chime.', price: 0 },
  { id: 'shatter', slot: 'levelFx', name: 'Shatter', description: 'Glass shards burst outward with a bright sparkle.', price: 400 },
  { id: 'surge', slot: 'levelFx', name: 'Surge', description: 'A beam of light rises with a deep sweep.', price: 400 },
  { id: 'bloom', slot: 'levelFx', name: 'Bloom', description: 'Soft rings bloom out with a gentle bell. Easy on the eyes.', price: 300 },
]

export const COSMETICS: Cosmetic[] = [...THEMES, ...AURAS, ...FRAMES, ...BADGES, ...LEVEL_FX]

export const SLOT_DEFAULT: Record<CosmeticSlot, string> = { theme: 'auto', aura: 'none', frame: 'cut', badge: 'box', levelFx: 'classic' }

/** Is this cosmetic available to wear? Free ones always, bought ones once owned, earned ones once earned. */
export function hasCosmetic(s: GameState, c: Cosmetic): boolean {
  if (c.price === 0) return true
  if (c.price === null) return !!c.earn?.check(s) || s.owned.includes(c.id)
  return s.owned.includes(c.id)
}

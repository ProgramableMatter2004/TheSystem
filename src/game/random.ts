// A small seeded random number generator.
// Seeding by date means the same day always rolls the same quests,
// which makes the picker predictable and testable.

export function seededRandom(seed: string): () => number {
  // Turn the seed text into a number (FNV-1a hash)...
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  // ...then run mulberry32, a tiny, well-known generator.
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Pick `count` items without repeats. Higher weight = more likely. */
export function weightedPick<T>(items: T[], weight: (item: T) => number, count: number, rand: () => number): T[] {
  const pool = items.map((item) => ({ item, w: Math.max(0, weight(item)) })).filter((p) => p.w > 0)
  const picked: T[] = []
  while (picked.length < count && pool.length > 0) {
    const total = pool.reduce((sum, p) => sum + p.w, 0)
    let roll = rand() * total
    let index = 0
    for (; index < pool.length - 1; index++) {
      roll -= pool[index].w
      if (roll < 0) break
    }
    picked.push(pool[index].item)
    pool.splice(index, 1)
  }
  return picked
}

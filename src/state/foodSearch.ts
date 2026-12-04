// Optional food lookup using Open Food Facts, a free and open food database (no account, no ads).
// This is the ONLY part of the app that goes online, and only when the Player taps Search:
// just the words typed are sent. Nothing about the Player is sent.
import type { Macros } from '../game/types'

export interface FoodHit {
  name: string
  brand: string
  per100g: Macros
  /** Per one serving, when the product lists a serving size. */
  perServing: Macros | null
  servingText: string
}

type Nutriments = Record<string, number | string | undefined>
interface Product {
  product_name?: string
  brands?: string | string[]
  nutriments?: Nutriments
  serving_size?: string
}

const FIELDS = 'product_name,brands,nutriments,serving_size'

const num = (v: unknown) => (typeof v === 'number' ? v : Number(v) || 0)

function macrosFrom(n: Nutriments, suffix: '_100g' | '_serving'): Macros | null {
  const kcal = num(n[`energy-kcal${suffix}`]) || num(n[`energy${suffix}`]) / 4.184
  if (!kcal) return null
  return {
    calories: Math.round(kcal),
    protein: Math.round(num(n[`proteins${suffix}`]) * 10) / 10,
    carbs: Math.round(num(n[`carbohydrates${suffix}`]) * 10) / 10,
    fat: Math.round(num(n[`fat${suffix}`]) * 10) / 10,
  }
}

function toHits(products: Product[]): FoodHit[] {
  const out: FoodHit[] = []
  for (const p of products) {
    if (!p.product_name || !p.nutriments) continue
    const per100g = macrosFrom(p.nutriments, '_100g')
    if (!per100g) continue
    out.push({
      name: p.product_name,
      brand: Array.isArray(p.brands) ? p.brands.join(', ') : (p.brands ?? ''),
      per100g,
      perServing: macrosFrom(p.nutriments, '_serving'),
      servingText: p.serving_size ?? '',
    })
  }
  return out
}

/** Search the database. Tries the newer search service first, then the classic one. */
export async function searchFoods(query: string, signal?: AbortSignal): Promise<FoodHit[]> {
  const q = encodeURIComponent(query.trim())
  try {
    const res = await fetch(`https://search.openfoodfacts.org/search?q=${q}&page_size=15&fields=${FIELDS}`, { signal })
    if (res.ok) {
      const data = (await res.json()) as { hits?: Product[] }
      if (data.hits) return toHits(data.hits)
    }
  } catch (e) {
    if (signal?.aborted) throw e
  }
  const res = await fetch(
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=15&fields=${FIELDS}`,
    { signal },
  )
  if (!res.ok) throw new Error('Search failed')
  const data = (await res.json()) as { products?: Product[] }
  return toHits(data.products ?? [])
}

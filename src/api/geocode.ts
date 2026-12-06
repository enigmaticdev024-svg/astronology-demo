import type { Place } from '../astro/types'
import { CITIES } from '../data/cities'

/**
 * Place search with time zone.
 * Uses the free Open-Meteo geocoding API (no key; returns IANA time zones).
 * Falls back to a bundled city list when offline.
 */
export async function searchPlaces(query: string, lang: string): Promise<Place[]> {
  const q = query.trim()
  if (q.length < 2) return []
  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 4000)
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=${lang}&format=json`
    const res = await fetch(url, { signal: ctrl.signal })
    clearTimeout(timer)
    if (!res.ok) throw new Error(String(res.status))
    const data = await res.json()
    const out: Place[] = (data.results ?? [])
      .filter((r: any) => r.timezone)
      .map((r: any) => ({
        name: [r.name, r.admin1 && !String(r.admin1).includes(r.name) ? r.admin1 : null, r.country].filter(Boolean).join(', '),
        lat: r.latitude,
        lon: r.longitude,
        tz: r.timezone,
      }))
    if (out.length) return out
  } catch {
    /* offline or blocked: use fallback */
  }
  const lq = q.toLowerCase()
  return CITIES.filter(c => c.name.toLowerCase().includes(lq)).slice(0, 8)
}

import { planetLongitude } from './ephemeris'
import { computeHouses } from './houses'
import { localBirthToUtc, msToUt } from './time'
import { NO_TIME_POINTS, type BirthInput, type NatalChart, type NatalPoint, type Planet } from './types'

export function buildNatalChart(input: BirthInput): NatalChart {
  const hasTime = !!input.time
  const { utcMs, offsetMinutes } = localBirthToUtc(input.date, input.time, input.place.tz)
  const ut = msToUt(utcMs)

  const points: Partial<Record<NatalPoint, number>> = {}
  for (const p of NO_TIME_POINTS) points[p] = planetLongitude(p as Planet, ut)

  let cusps: number[] | null = null
  let houseSystem: NatalChart['houseSystem'] = null
  if (hasTime) {
    points.Moon = planetLongitude('Moon', ut)
    const h = computeHouses(ut, input.place.lat, input.place.lon)
    points.Ascendant = h.asc
    points.MC = h.mc
    cusps = h.cusps
    houseSystem = h.system
  }
  return { input, utcMs, offsetMinutes, hasTime, points, cusps, houseSystem }
}

const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']

/** "15°23' Leo" — used in the admin only (never shown to customers). */
export function formatLon(lon: number): string {
  const totalMin = Math.round((((lon % 360) + 360) % 360) * 60) % (360 * 60)
  const sign = Math.floor(totalMin / 1800)
  const d = Math.floor((totalMin % 1800) / 60)
  const m = totalMin % 60
  return `${d}°${String(m).padStart(2, '0')}' ${SIGNS[sign]}`
}

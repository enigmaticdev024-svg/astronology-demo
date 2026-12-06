import * as A from 'astronomy-engine'
import type { Planet } from './types'
import { chironLongitude } from './chiron'

const BODY: Record<Exclude<Planet, 'Chiron'>, A.Body> = {
  Sun: A.Body.Sun,
  Moon: A.Body.Moon,
  Mercury: A.Body.Mercury,
  Venus: A.Body.Venus,
  Mars: A.Body.Mars,
  Jupiter: A.Body.Jupiter,
  Saturn: A.Body.Saturn,
  Uranus: A.Body.Uranus,
  Neptune: A.Body.Neptune,
  Pluto: A.Body.Pluto,
}

export const norm360 = (x: number) => ((x % 360) + 360) % 360
/** Normalise to (-180, 180] */
export const norm180 = (x: number) => {
  const v = norm360(x)
  return v > 180 ? v - 360 : v
}

/**
 * Apparent geocentric ecliptic longitude (tropical, true equinox of date), in degrees.
 * @param ut days since J2000 (UT)
 */
export function planetLongitude(p: Planet, ut: number): number {
  const t = new A.AstroTime(ut)
  switch (p) {
    case 'Sun':
      return A.SunPosition(t).elon
    case 'Moon':
      return A.EclipticGeoMoon(t).lon
    case 'Chiron':
      return chironLongitude(t)
    default:
      return A.Ecliptic(A.GeoVector(BODY[p], t, true)).elon
  }
}

/** Daily motion in degrees/day (negative = retrograde). */
export function planetSpeed(p: Planet, ut: number): number {
  const h = p === 'Moon' ? 0.05 : 0.5
  return norm180(planetLongitude(p, ut + h) - planetLongitude(p, ut - h)) / (2 * h)
}

export function trueObliquity(ut: number): number {
  return A.e_tilt(new A.AstroTime(ut)).tobl
}

/** Greenwich apparent sidereal time in degrees. */
export function gastDeg(ut: number): number {
  return A.SiderealTime(new A.AstroTime(ut)) * 15
}

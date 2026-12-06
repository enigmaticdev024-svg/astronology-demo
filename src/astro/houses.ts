import { gastDeg, norm360, trueObliquity } from './ephemeris'

const DEG = Math.PI / 180
const RAD = 180 / Math.PI

export interface HouseResult {
  asc: number
  mc: number
  cusps: number[] // 12 cusps, index 0 = house 1
  system: 'Placidus' | 'Porphyry'
  ramc: number
  obliquity: number
}

/** Ecliptic longitude of the point on the ecliptic with right ascension `ra` (deg). */
const raToLon = (ra: number, eps: number) => norm360(Math.atan2(Math.sin(ra * DEG), Math.cos(ra * DEG) * Math.cos(eps)) * RAD)

function placidusCusp(ramc: number, eps: number, phi: number, which: 11 | 12 | 2 | 3): number | null {
  // initial guess: equal division in RA
  const guess = { 11: 30, 12: 60, 2: 120, 3: 150 }[which]
  let lon = raToLon(ramc + guess, eps)
  for (let k = 0; k < 60; k++) {
    const dec = Math.asin(Math.sin(eps) * Math.sin(lon * DEG))
    const x = -Math.tan(phi) * Math.tan(dec)
    if (Math.abs(x) > 1) return null // circumpolar: Placidus undefined
    const dsa = Math.acos(x) * RAD // diurnal semi-arc
    const nsa = 180 - dsa
    const ra =
      which === 11 ? ramc + dsa / 3 :
      which === 12 ? ramc + (2 * dsa) / 3 :
      which === 2 ? ramc + 180 - (2 * nsa) / 3 :
      ramc + 180 - nsa / 3
    const next = raToLon(ra, eps)
    const diff = Math.abs(((next - lon + 540) % 360) - 180)
    lon = next
    if (diff < 1e-9) break
  }
  return lon
}

/**
 * Ascendant, MC and Placidus house cusps.
 * @param ut days since J2000 (UT)
 * @param lat geographic latitude (deg, north +)
 * @param lon geographic longitude (deg, east +)
 */
export function computeHouses(ut: number, lat: number, lon: number): HouseResult {
  const epsDeg = trueObliquity(ut)
  const eps = epsDeg * DEG
  const phi = lat * DEG
  const ramc = norm360(gastDeg(ut) + lon)
  const r = ramc * DEG
  const mc = norm360(Math.atan2(Math.sin(r), Math.cos(r) * Math.cos(eps)) * RAD)
  const asc = norm360(Math.atan2(Math.cos(r), -(Math.sin(r) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps))) * RAD)

  const c11 = placidusCusp(ramc, eps, phi, 11)
  const c12 = placidusCusp(ramc, eps, phi, 12)
  const c2 = placidusCusp(ramc, eps, phi, 2)
  const c3 = placidusCusp(ramc, eps, phi, 3)

  let system: HouseResult['system'] = 'Placidus'
  let cusps: number[]
  if (c11 === null || c12 === null || c2 === null || c3 === null) {
    // Polar latitudes: Placidus is undefined -> Porphyry fallback (quadrant trisection)
    system = 'Porphyry'
    const ic = norm360(mc + 180)
    const q1 = norm360(ic - asc) / 3 // ASC -> IC
    const q2 = norm360(asc - mc) / 3 // MC -> ASC
    cusps = [
      asc, norm360(asc + q1), norm360(asc + 2 * q1),
      ic, norm360(ic + q2), norm360(ic + 2 * q2),
      norm360(asc + 180), norm360(asc + 180 + q1), norm360(asc + 180 + 2 * q1),
      mc, norm360(mc + q2), norm360(mc + 2 * q2),
    ]
  } else {
    cusps = [
      asc, c2, c3,
      norm360(mc + 180), norm360(c11 + 180), norm360(c12 + 180),
      norm360(asc + 180), norm360(c2 + 180), norm360(c3 + 180),
      mc, c11, c12,
    ]
  }
  return { asc, mc, cusps, system, ramc, obliquity: epsDeg }
}

/** House number (1–12) that ecliptic longitude `lon` falls in. */
export function houseOf(lon: number, cusps: number[]): number {
  for (let i = 0; i < 12; i++) {
    const a = cusps[i]
    const b = cusps[(i + 1) % 12]
    if (norm360(lon - a) < norm360(b - a)) return i + 1
  }
  return 12
}

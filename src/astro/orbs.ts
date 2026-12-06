import { ASPECTS, NATAL_POINTS, TRANSIT_PLANETS, type Aspect, type NatalPoint, type Planet } from './types'

/** Full orb matrix: transiting planet -> aspect -> natal point -> orb in degrees. */
export type OrbTable = Record<Planet, Record<Aspect, Record<NatalPoint, number>>>

export const DEFAULT_ASPECT_ORB: Record<Aspect, number> = {
  conjunction: 3,
  opposition: 3,
  square: 2.5,
  trine: 2,
  sextile: 1.5,
}

export const DEFAULT_PLANET_FACTOR: Record<Planet, number> = {
  Sun: 1, Moon: 1, Mercury: 0.8, Venus: 0.8, Mars: 0.8,
  Jupiter: 1, Saturn: 1, Chiron: 0.7, Uranus: 0.8, Neptune: 0.7, Pluto: 0.7,
}

export const DEFAULT_POINT_FACTOR: Record<NatalPoint, number> = {
  Sun: 1, Moon: 1, Ascendant: 1, MC: 1,
  Mercury: 0.8, Venus: 0.8, Mars: 0.8, Jupiter: 0.8, Saturn: 0.8,
  Chiron: 0.7, Uranus: 0.7, Neptune: 0.7, Pluto: 0.7,
}

const round1 = (x: number) => Math.round(x * 10) / 10

export function buildOrbTable(
  aspectOrb = DEFAULT_ASPECT_ORB,
  planetFactor = DEFAULT_PLANET_FACTOR,
  pointFactor = DEFAULT_POINT_FACTOR,
): OrbTable {
  const t = {} as OrbTable
  for (const p of TRANSIT_PLANETS) {
    t[p] = {} as OrbTable[Planet]
    for (const a of ASPECTS) {
      t[p][a] = {} as Record<NatalPoint, number>
      for (const n of NATAL_POINTS) t[p][a][n] = round1(aspectOrb[a] * planetFactor[p] * pointFactor[n])
    }
  }
  return t
}

export const DEFAULT_ORBS: OrbTable = buildOrbTable()

export function getOrb(table: OrbTable, p: Planet, a: Aspect, n: NatalPoint): number {
  return table[p]?.[a]?.[n] ?? DEFAULT_ORBS[p][a][n]
}

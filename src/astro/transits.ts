import { norm180, planetLongitude } from './ephemeris'
import { houseOf } from './houses'
import { ordinal } from './ordinal'
import { getOrb, type OrbTable } from './orbs'
import { msToUt, utToMs } from './time'
import {
  ASPECT_ANGLES, ASPECTS, FAST_PLANETS, TRANSIT_PLANETS,
  type Aspect, type NatalChart, type NatalPoint, type Pass, type Planet, type TransitResult,
} from './types'

/**
 * Search parameters per transiting planet (all in days).
 *  step     – grid step for scanning (edges are then refined by bisection)
 *  gap      – passes separated by less than this are merged into one transit
 *             (retrograde loops: direct -> retrograde -> direct pass)
 *  maxSpan  – how far to search before/after "now" for the first entry / last exit
 */
interface Cfg { step: number; gap: number; maxSpan: number; houseStep: number; houseMaxSpan: number }
const CFG: Record<Planet, Cfg> = {
  Moon: { step: 1 / 24, gap: 0, maxSpan: 5, houseStep: 1 / 24, houseMaxSpan: 6 },
  Sun: { step: 0.25, gap: 0, maxSpan: 40, houseStep: 0.25, houseMaxSpan: 120 },
  Mercury: { step: 0.25, gap: 45, maxSpan: 200, houseStep: 0.25, houseMaxSpan: 300 },
  Venus: { step: 0.25, gap: 60, maxSpan: 250, houseStep: 0.5, houseMaxSpan: 400 },
  Mars: { step: 0.5, gap: 120, maxSpan: 400, houseStep: 0.5, houseMaxSpan: 800 },
  Jupiter: { step: 1, gap: 200, maxSpan: 900, houseStep: 2, houseMaxSpan: 2500 },
  Saturn: { step: 1, gap: 250, maxSpan: 1500, houseStep: 2, houseMaxSpan: 5000 },
  Chiron: { step: 2, gap: 300, maxSpan: 2500, houseStep: 5, houseMaxSpan: 12000 },
  Uranus: { step: 2, gap: 330, maxSpan: 3000, houseStep: 5, houseMaxSpan: 12000 },
  Neptune: { step: 2, gap: 330, maxSpan: 3000, houseStep: 5, houseMaxSpan: 16000 },
  Pluto: { step: 2, gap: 330, maxSpan: 3000, houseStep: 5, houseMaxSpan: 16000 },
}

/** Precision of start/end times after bisection (days) ≈ 30 seconds. */
const EPS_DAYS = 30 / 86400

/** Memoised longitude samples on a regular grid around "now". */
class Sampler {
  private cache = new Map<number, number>()
  constructor(readonly planet: Planet, readonly nowUt: number, readonly step: number) {}
  ut(k: number) { return this.nowUt + k * this.step }
  lon(k: number) {
    let v = this.cache.get(k)
    if (v === undefined) { v = planetLongitude(this.planet, this.ut(k)); this.cache.set(k, v) }
    return v
  }
}

/** Bisect between ut a (state sa) and ut b (state !sa) to find the switching moment. */
function bisect(f: (ut: number) => boolean, a: number, b: number): number {
  const fa = f(a)
  while (Math.abs(b - a) > EPS_DAYS) {
    const m = (a + b) / 2
    if (f(m) === fa) a = m
    else b = m
  }
  return (a + b) / 2
}

interface Expansion { first: number; last: number; openStart: boolean; openEnd: boolean }

/**
 * Starting at grid index k0 (inside), walk backwards and forwards until we have been
 * outside for longer than `gapSteps`, giving the first entry and last exit of the
 * transit including retrograde re-entries.
 */
function expand(inside: (k: number) => boolean, k0: number, gapSteps: number, maxSteps: number): Expansion {
  let first = k0, openStart = false
  for (let k = k0 - 1; ; k--) {
    if (k0 - k > maxSteps) { openStart = true; break }
    if (inside(k)) first = k
    else if (first - k > gapSteps) break
  }
  let last = k0, openEnd = false
  for (let k = k0 + 1; ; k++) {
    if (k - k0 > maxSteps) { openEnd = true; break }
    if (inside(k)) last = k
    else if (k - last > gapSteps) break
  }
  return { first, last, openStart, openEnd }
}

/** Grid runs [a,b] of consecutive inside indices within [first,last]. */
function runs(inside: (k: number) => boolean, first: number, last: number): [number, number][] {
  const out: [number, number][] = []
  let start: number | null = null
  for (let k = first; k <= last; k++) {
    if (inside(k)) { if (start === null) start = k }
    else if (start !== null) { out.push([start, k - 1]); start = null }
  }
  if (start !== null) out.push([start, last])
  return out
}

/** Search outward from k=0 for the inside index closest to now within ±range. */
function nearestInside(inside: (k: number) => boolean, range: number): number | null {
  if (inside(0)) return 0
  for (let d = 1; d <= range; d++) {
    if (inside(-d)) return -d
    if (inside(d)) return d
  }
  return null
}

function buildPasses(
  s: Sampler, ins: (k: number) => boolean, insUt: (ut: number) => boolean, e: Expansion,
): Pass[] {
  return runs(ins, e.first, e.last).map(([a, b], i, arr) => {
    const startUt = e.openStart && i === 0 ? s.ut(a) : bisect(insUt, s.ut(a - 1), s.ut(a))
    const endUt = e.openEnd && i === arr.length - 1 ? s.ut(b) : bisect(insUt, s.ut(b), s.ut(b + 1))
    return { start: utToMs(startUt), end: utToMs(endUt) }
  })
}

function aspectTransit(
  planet: Planet, aspect: Aspect, point: NatalPoint, natalLon: number, orb: number, s: Sampler, nowMs: number,
): TransitResult | null {
  const cfg = CFG[planet]
  const angle = ASPECT_ANGLES[aspect]
  const sepAt = (lon: number) => Math.abs(Math.abs(norm180(lon - natalLon)) - angle)
  const ins = (k: number) => sepAt(s.lon(k)) <= orb
  const insUt = (ut: number) => sepAt(planetLongitude(planet, ut)) <= orb

  const gapSteps = Math.ceil(cfg.gap / cfg.step)
  const k0 = nearestInside(ins, gapSteps)
  if (k0 === null) return null
  const e = expand(ins, k0, gapSteps, Math.ceil(cfg.maxSpan / cfg.step))
  const passes = buildPasses(s, ins, insUt, e)
  const start = passes[0].start
  const end = passes[passes.length - 1].end
  if (nowMs < start || nowMs > end) return null

  // exact hits: zero crossings of the signed distance to +angle / -angle
  const targets = angle === 0 || angle === 180 ? [angle] : [angle, -angle]
  const exact: number[] = []
  for (const tgt of targets) {
    const g = (lon: number) => norm180(norm180(lon - natalLon) - tgt)
    for (let k = e.first - 1; k <= e.last; k++) {
      const g1 = g(s.lon(k)), g2 = g(s.lon(k + 1))
      if (Math.sign(g1) !== Math.sign(g2) && Math.abs(g1) < 10 && Math.abs(g2) < 10) {
        const pos = (ut: number) => g(planetLongitude(planet, ut)) > 0
        exact.push(utToMs(bisect(pos, s.ut(k), s.ut(k + 1))))
      }
    }
  }
  exact.sort((a, b) => a - b)

  return {
    kind: 'aspect',
    key: `${planet} ${aspect} ${point}`,
    planet, aspect, point, orb,
    start, end, passes, exact,
    openStart: e.openStart, openEnd: e.openEnd,
    withTime: FAST_PLANETS.includes(planet),
  }
}

function houseTransit(planet: Planet, cusps: number[], s: Sampler, nowMs: number): TransitResult {
  const cfg = CFG[planet]
  const house = houseOf(s.lon(0), cusps)
  const ins = (k: number) => houseOf(s.lon(k), cusps) === house
  const insUt = (ut: number) => houseOf(planetLongitude(planet, ut), cusps) === house
  const gapSteps = Math.ceil(cfg.gap / cfg.houseStep)
  const e = expand(ins, 0, gapSteps, Math.ceil(cfg.houseMaxSpan / cfg.houseStep))
  const passes = buildPasses(s, ins, insUt, e)
  return {
    kind: 'house',
    key: `${planet} in ${ordinal(house)} house`,
    planet, house,
    start: passes[0].start,
    end: passes[passes.length - 1].end,
    passes, exact: [],
    openStart: e.openStart, openEnd: e.openEnd,
    withTime: FAST_PLANETS.includes(planet),
  }
}

export { ordinal }

/** Importance order: slow planets first. */
const PLANET_RANK = [...TRANSIT_PLANETS].reverse()

export interface TransitOptions {
  includeHouses?: boolean
  planets?: Planet[]
}

/**
 * All transits active at `nowMs` for the natal chart: aspects of the 11 transiting planets
 * to every available natal point, plus house transits (Placidus) if the birth time is known.
 */
export function findTransits(chart: NatalChart, orbs: OrbTable, nowMs: number, opts: TransitOptions = {}): TransitResult[] {
  const nowUt = msToUt(nowMs)
  const out: TransitResult[] = []
  for (const planet of opts.planets ?? TRANSIT_PLANETS) {
    const s = new Sampler(planet, nowUt, CFG[planet].step)
    for (const [point, natalLon] of Object.entries(chart.points) as [NatalPoint, number][]) {
      for (const aspect of ASPECTS) {
        const orb = getOrb(orbs, planet, aspect, point)
        if (orb <= 0) continue
        const t = aspectTransit(planet, aspect, point, natalLon, orb, s, nowMs)
        if (t) out.push(t)
      }
    }
    if (chart.cusps && opts.includeHouses !== false) {
      const hs = new Sampler(planet, nowUt, CFG[planet].houseStep)
      out.push(houseTransit(planet, chart.cusps, hs, nowMs))
    }
  }
  return out.sort((a, b) =>
    PLANET_RANK.indexOf(a.planet) - PLANET_RANK.indexOf(b.planet) ||
    (a.kind === b.kind ? a.start - b.start : a.kind === 'aspect' ? -1 : 1))
}

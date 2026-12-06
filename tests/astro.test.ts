import { describe, expect, test } from 'vitest'
import { norm180, planetLongitude } from '../src/astro/ephemeris'
import { computeHouses, houseOf } from '../src/astro/houses'
import { buildNatalChart } from '../src/astro/natal'
import { DEFAULT_ORBS } from '../src/astro/orbs'
import { localBirthToUtc, msToUt } from '../src/astro/time'
import { findTransits } from '../src/astro/transits'
import type { NatalChart } from '../src/astro/types'

const ut = (iso: string) => msToUt(Date.parse(iso))
const near = (a: number, b: number, tol: number) => expect(Math.abs(norm180(a - b))).toBeLessThan(tol)

describe('ephemeris', () => {
  test('Sun at J2000', () => near(planetLongitude('Sun', ut('2000-01-01T12:00Z')), 280.37, 0.01))
  test.each([
    ['Saturn', '2025-05-25T04:00Z', 0],
    ['Pluto', '2024-11-19T20:30Z', 300],
    ['Neptune', '2025-03-30T12:00Z', 0],
    ['Uranus', '2025-07-07T07:45Z', 60],
    ['Jupiter', '2025-06-09T22:00Z', 90],
  ] as const)('%s sign ingress %s', (p, iso, lon) => near(planetLongitude(p, ut(iso)), lon, 0.02))
  test('Chiron Aries ingress 2018 (approximate body)', () => near(planetLongitude('Chiron', ut('2018-04-17T12:00Z')), 0, 1.0))
})

describe('time zones', () => {
  test.each([
    ['1945-06-01', '12:00', 'Europe/Berlin', 180], // double summer time
    ['1970-06-01', '12:00', 'Europe/London', 60], // British Standard Time
    ['1990-07-01', '12:00', 'America/New_York', -240],
    ['1990-01-01', '12:00', 'America/New_York', -300],
    ['1979-06-01', '12:00', 'Europe/Berlin', 60], // no DST in West Germany 1979
  ])('%s %s %s', (d, t, z, off) => expect(localBirthToUtc(d, t, z).offsetMinutes).toBe(off))
})

describe('natal chart', () => {
  // Einstein: 14 Mar 1879, 11:30 LMT Ulm (48N24, 9E59) = 10:50 UT. ASC 11°38' Cancer, MC 12°49' Pisces
  const c = buildNatalChart({ date: '1879-03-14', time: '10:50', place: { name: 'Ulm', lat: 48.4, lon: 9.98, tz: 'UTC' } })
  test('Sun / Moon', () => { near(c.points.Sun!, 353.5, 0.1); near(c.points.Moon!, 254.5, 0.2) })
  test('ASC / MC', () => { near(c.points.Ascendant!, 101.63, 0.3); near(c.points.MC!, 342.82, 0.3) })
  test('Placidus cusps ordered', () => {
    const arcs = c.cusps!.map((x, i) => ((c.cusps![(i + 1) % 12] - x + 360) % 360))
    expect(arcs.every(a => a > 5 && a < 90)).toBe(true)
    expect(arcs.reduce((a, b) => a + b)).toBeCloseTo(360, 6)
    expect(houseOf(c.cusps![0] + 0.01, c.cusps!)).toBe(1)
    expect(houseOf(c.cusps![9] - 0.01, c.cusps!)).toBe(9)
  })
  test('no birth time → no Moon/ASC/MC/houses', () => {
    const n = buildNatalChart({ date: '1990-05-05', time: null, place: { name: 'Berlin', lat: 52.52, lon: 13.4, tz: 'Europe/Berlin' } })
    expect(n.points.Moon).toBeUndefined(); expect(n.points.Ascendant).toBeUndefined(); expect(n.cusps).toBeNull()
  })
  test('polar fallback', () => expect(computeHouses(ut('2020-12-21T12:00Z'), 78, 15).system).toBe('Porphyry'))
})

describe('transits', () => {
  const chartWith = (points: NatalChart['points']): NatalChart => ({
    input: {} as any, utcMs: 0, offsetMinutes: 0, hasTime: false, points, cusps: null, houseSystem: null,
  })
  test('Saturn retrograde: passes merge into one transit with 3 exact hits', () => {
    const now = Date.parse('2025-11-28T00:00Z') // Saturn stationary direct ~25° Pisces (outside orb)
    const res = findTransits(chartWith({ Sun: 0.5 }), DEFAULT_ORBS, now, { planets: ['Saturn'] })
    const t = res.find(r => r.key === 'Saturn conjunction Sun')!
    expect(t).toBeTruthy()
    expect(t.passes.length).toBe(2)
    expect(t.exact.length).toBe(3)
    expect(t.start).toBeLessThan(Date.parse('2025-06-01'))
    expect(t.end).toBeGreaterThan(Date.parse('2026-02-15'))
    // edges really are at orb boundary
    const sep = (ms: number) => Math.abs(norm180(planetLongitude('Saturn', msToUt(ms)) - 0.5))
    expect(sep(t.start)).toBeCloseTo(3, 2)
    expect(sep(t.end)).toBeCloseTo(3, 2)
  })
  test('full chart runs fast and includes house transits', () => {
    const c = buildNatalChart({ date: '1988-09-14', time: '07:45', place: { name: 'Vienna', lat: 48.21, lon: 16.37, tz: 'Europe/Vienna' } })
    const t0 = performance.now()
    const res = findTransits(c, DEFAULT_ORBS, Date.parse('2026-12-06T12:00Z'))
    const ms = performance.now() - t0
    console.log(`${res.length} transits in ${ms.toFixed(0)} ms`)
    for (const r of res) console.log(r.key.padEnd(32), new Date(r.start).toISOString(), new Date(r.end).toISOString(), r.passes.length, r.exact.length)
    expect(res.filter(r => r.kind === 'house').length).toBe(11)
    expect(ms).toBeLessThan(5000)
  })
})

import { test, expect } from 'vitest'
import { writeFileSync } from 'node:fs'
import { buildNatalChart } from '../src/astro/natal'
import { findTransits } from '../src/astro/transits'
import { DEFAULT_ORBS } from '../src/astro/orbs'
import { buildReport } from '../src/pdf/report'

test('builds a PDF with texts, skipping missing ones', () => {
  const birth = { date: '1988-09-14', time: '07:45', place: { name: 'Wien, Österreich', lat: 48.21, lon: 16.37, tz: 'Europe/Vienna' } }
  const chart = buildNatalChart(birth)
  const nowMs = Date.parse('2026-12-06T12:00Z')
  const reading = { chart, transits: findTransits(chart, DEFAULT_ORBS, nowMs), nowMs }
  for (const lang of ['de', 'en'] as const) {
    const r = buildReport({ lang, name: 'Jürgen', birth, reading, orderNumber: 10042 })
    expect(r.included.length).toBeGreaterThan(5)
    expect(r.included.length + r.missing.length).toBe(reading.transits.length)
    if (process.env.PDF_OUT) writeFileSync(`${process.env.PDF_OUT}/report-${lang}.pdf`, Buffer.from(r.doc.output('arraybuffer')))
  }
})

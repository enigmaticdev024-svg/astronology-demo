/// <reference lib="webworker" />
import { buildNatalChart } from './natal'
import { findTransits } from './transits'

self.onmessage = (e: MessageEvent) => {
  const { id, birth, orbs, nowMs } = e.data
  try {
    const chart = buildNatalChart(birth)
    const transits = findTransits(chart, orbs, nowMs)
    ;(self as unknown as Worker).postMessage({ id, reading: { chart, transits, nowMs } })
  } catch (err) {
    ;(self as unknown as Worker).postMessage({ id, error: err instanceof Error ? err.message : String(err) })
  }
}

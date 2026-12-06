import type { OrbTable } from './orbs'
import type { BirthInput, NatalChart, TransitResult } from './types'

export interface Reading {
  chart: NatalChart
  transits: TransitResult[]
  /** Moment the transits were calculated for (ms epoch) */
  nowMs: number
}

let worker: Worker | null = null
let seq = 0
const pending = new Map<number, { resolve: (r: Reading) => void; reject: (e: Error) => void }>()

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent) => {
      const p = pending.get(e.data.id)
      if (!p) return
      pending.delete(e.data.id)
      if (e.data.error) p.reject(new Error(e.data.error))
      else p.resolve(e.data.reading)
    }
  }
  return worker
}

/** Calculate natal chart + current transits in a Web Worker (keeps the UI responsive). */
export function computeReading(birth: BirthInput, orbs: OrbTable, nowMs = Date.now()): Promise<Reading> {
  const id = ++seq
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    getWorker().postMessage({ id, birth, orbs, nowMs })
  })
}

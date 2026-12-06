import type { Reading } from '../astro/compute'
import type { BirthInput } from '../astro/types'

/** Funnel state (birth data + calculated preview) kept per browser tab. */
export interface FunnelState { birth: BirthInput; reading: Reading }

const KEY = 'astro-proto:funnel'
export const getFunnel = (): FunnelState | null => {
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') } catch { return null }
}
export const setFunnel = (s: FunnelState) => sessionStorage.setItem(KEY, JSON.stringify(s))

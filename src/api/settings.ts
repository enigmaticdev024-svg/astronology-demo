import { DEFAULT_ORBS, type OrbTable } from '../astro/orbs'
import { delay, load, save } from './storage'

export interface Settings {
  /** PDFs go to the owner first; owner approves before the customer receives them. */
  approvalMode: boolean
  /** Customers cannot order; landing shows a notice. */
  salesPaused: boolean
  /** Show "N readings delivered" social-proof counter on the landing page. */
  showCounter: boolean
  /** Starting value added to the real order count. */
  counterBase: number
  priceCents: number
  currency: 'EUR'
  ownerEmail: string
  adminPassword: string
}

export const DEFAULT_SETTINGS: Settings = {
  approvalMode: true,
  salesPaused: false,
  showCounter: true,
  counterBase: 1240,
  priceCents: 1900,
  currency: 'EUR',
  ownerEmail: 'owner@example.com',
  adminPassword: 'admin',
}

export const getSettings = (): Settings => ({ ...DEFAULT_SETTINGS, ...load<Partial<Settings>>('settings', {}) })

export async function updateSettings(patch: Partial<Settings>) {
  await delay(150)
  const next = { ...getSettings(), ...patch }
  save('settings', next)
  return next
}

export const getOrbs = (): OrbTable => load<OrbTable>('orbs', DEFAULT_ORBS)
export async function saveOrbs(table: OrbTable) {
  await delay(200)
  save('orbs', table)
}

export const formatPrice = (s: Settings, lang: string) =>
  new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-IE', { style: 'currency', currency: s.currency }).format(s.priceCents / 100)

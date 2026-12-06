import type { TransitResult } from '../astro/types'
import type { DictKey, Lang } from '../i18n/dict'

const locale = (lang: Lang) => (lang === 'de' ? 'de-DE' : 'en-GB')

export function fmtDate(ms: number, lang: Lang, withTime = false) {
  return new Intl.DateTimeFormat(locale(lang), {
    day: 'numeric', month: 'short', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(ms)
}

export function fmtDateTime(ms: number, lang: Lang = 'en') {
  return new Intl.DateTimeFormat(locale(lang), { dateStyle: 'medium', timeStyle: 'short' }).format(ms)
}

/** "3 Mar 2026 – 18 Nov 2026", with time of day for fast planets. */
export function fmtPeriod(t: Pick<TransitResult, 'start' | 'end' | 'withTime' | 'openStart' | 'openEnd'>, lang: Lang) {
  const a = (t.openStart ? '≤ ' : '') + fmtDate(t.start, lang, t.withTime)
  const b = (t.openEnd ? '≥ ' : '') + fmtDate(t.end, lang, t.withTime)
  return `${a} – ${b}`
}

export function durationKey(t: Pick<TransitResult, 'start' | 'end'>): DictKey {
  const days = (t.end - t.start) / 86_400_000
  if (days < 1.5) return 'dur.hours'
  if (days < 14) return 'dur.days'
  if (days < 60) return 'dur.weeks'
  if (days < 365) return 'dur.months'
  return 'dur.years'
}

/** Progress (0–1) of "now" through the transit period. */
export const progress = (t: Pick<TransitResult, 'start' | 'end'>, now: number) =>
  Math.min(1, Math.max(0, (now - t.start) / (t.end - t.start)))

export const fmtBirthDate = (iso: string, lang: Lang) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, d))
}

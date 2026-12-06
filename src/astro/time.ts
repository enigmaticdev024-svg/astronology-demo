import { DateTime } from 'luxon'

export const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0)
export const DAY_MS = 86_400_000

export const msToUt = (ms: number) => (ms - J2000_MS) / DAY_MS
export const utToMs = (ut: number) => J2000_MS + ut * DAY_MS

/**
 * Convert a local civil birth date/time at an IANA zone into UTC.
 * Luxon uses the browser's IANA tz database (Intl), which contains historical
 * offsets and DST rules (e.g. Berlin double summer time 1945, British Standard Time 1968–71).
 * Without a birth time, 12:00 local is used (standard convention).
 */
export function localBirthToUtc(date: string, time: string | null, zone: string) {
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = (time ?? '12:00').split(':').map(Number)
  const dt = DateTime.fromObject({ year: y, month: m, day: d, hour: hh, minute: mm }, { zone })
  if (!dt.isValid) throw new Error(`Invalid birth date/time or zone: ${dt.invalidExplanation}`)
  return { utcMs: dt.toMillis(), offsetMinutes: dt.offset }
}

import type { TransitResult } from '../astro/types'
import type { TextEntry } from '../data/texts'
import { useI18n } from '../i18n'
import { durationKey, fmtDate, fmtPeriod, progress } from '../lib/format'

/** Customer-facing card. Deliberately shows NO planet / aspect names — only title, core meaning and period. */
export default function TransitCard({ t: tr, text, now, index }: { t: TransitResult; text: TextEntry; now: number; index: number }) {
  const { t, lang } = useI18n()
  const p = progress(tr, now)
  const nextPeak = tr.exact.find(e => e > now)
  return (
    <article className="card p-5 sm:p-6">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="font-serif text-lg text-gold-400">{String(index + 1).padStart(2, '0')}</span>
        <span className="rounded-full border border-gold-400/30 bg-gold-400/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-gold-300">
          {t(durationKey(tr))}
        </span>
      </div>
      <h3 className="font-serif text-2xl font-semibold leading-tight text-white">{text.title}</h3>
      <p className="mt-2 text-[15px] leading-relaxed text-slate-300">{text.core}</p>
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>{fmtPeriod(tr, lang)}</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-gold-500 to-gold-300" style={{ width: `${Math.max(3, p * 100)}%` }} />
        </div>
        {nextPeak && <div className="mt-1.5 text-xs text-slate-500">{t('preview.peak', { date: fmtDate(nextPeak, lang, tr.withTime) })}</div>}
      </div>
    </article>
  )
}

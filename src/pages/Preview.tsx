import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '../api/hooks'
import { formatPrice, getSettings } from '../api/settings'
import { getText } from '../api/texts'
import TransitCard from '../components/TransitCard'
import { useI18n } from '../i18n'
import { fmtBirthDate } from '../lib/format'
import { getFunnel } from '../lib/session'

/** Transits lasting at least this long are grouped as "long-term cycles". */
const LONG_MS = 60 * 86_400_000

export default function Preview() {
  const { t, lang } = useI18n()
  const nav = useNavigate()
  const settings = useStore(getSettings)
  const funnel = getFunnel()
  if (!funnel) return <Navigate to="/" replace />

  const { birth, reading } = funnel
  const items = reading.transits
    .map(tr => ({ tr, text: getText(tr.key, lang) }))
    .filter((x): x is { tr: typeof x.tr; text: NonNullable<typeof x.text> } => !!x.text)
  const price = formatPrice(settings, lang)

  const cta = (
    <button className="btn-gold w-full text-lg" disabled={settings.salesPaused || !items.length} onClick={() => nav('/checkout')}>
      {t('preview.cta', { price })}
    </button>
  )

  return (
    <div className="mx-auto max-w-3xl pt-2">
      <div className="mb-6 text-center">
        <h1 className="font-serif text-4xl font-semibold text-white sm:text-5xl">{t('preview.title')}</h1>
        <p className="mt-2 text-slate-300">{t('preview.sub', { n: items.length })}</p>
        <p className="mt-3 text-sm text-slate-500">
          {t('preview.for', { date: fmtBirthDate(birth.date, lang) + (birth.time ? `, ${birth.time}` : ''), place: birth.place.name })}
          {' · '}
          <Link to="/" className="text-gold-400 underline underline-offset-2">{t('preview.edit')}</Link>
        </p>
      </div>

      {!items.length && <div className="card p-6 text-center text-slate-300">{t('preview.none')}</div>}

      {([
        ['preview.long', 'preview.longSub', items.filter(x => x.tr.end - x.tr.start >= LONG_MS)],
        ['preview.short', 'preview.shortSub', items.filter(x => x.tr.end - x.tr.start < LONG_MS)],
      ] as const).map(([title, sub, group], gi) => group.length > 0 && (
        <section key={title} className="mt-8 first:mt-0">
          <div className="mb-3 flex items-baseline justify-between gap-3 border-b border-white/10 pb-2">
            <h2 className="font-serif text-2xl font-semibold text-gold-300">{t(title)}</h2>
            <span className="text-right text-xs text-slate-500">{t(sub)}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {group.map(({ tr, text }, i) => (
              <TransitCard key={tr.key} t={tr} text={text} now={reading.nowMs} index={gi === 0 ? i : i + items.length - group.length} />
            ))}
          </div>
        </section>
      ))}

      {items.length > 0 && (
        <section className="card relative mt-8 overflow-hidden p-6 text-center sm:p-8">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-gold-400/10 to-transparent" />
          <h2 className="font-serif text-3xl font-semibold text-gold-300">{t('preview.lockedTitle')}</h2>
          <p className="mx-auto mt-2 max-w-lg text-slate-300">{t('preview.lockedBody', { n: items.length })}</p>
          <div className="mx-auto mt-4 max-w-md select-none space-y-1.5 text-left blur-[3px]" aria-hidden>
            <div className="h-2.5 w-11/12 rounded bg-white/15" /><div className="h-2.5 w-full rounded bg-white/15" />
            <div className="h-2.5 w-4/5 rounded bg-white/15" /><div className="h-2.5 w-10/12 rounded bg-white/15" />
          </div>
          <div className="mx-auto mt-6 hidden max-w-sm sm:block">{cta}</div>
          {settings.salesPaused && <p className="mt-3 text-sm text-amber-300">{t('preview.paused')}</p>}
        </section>
      )}

      {/* sticky CTA on mobile */}
      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-night-950/90 p-3 backdrop-blur sm:hidden" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
          {cta}
        </div>
      )}
    </div>
  )
}

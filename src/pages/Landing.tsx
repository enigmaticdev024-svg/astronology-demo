import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../api/hooks'
import { deliveredCount } from '../api/orders'
import { getOrbs, getSettings } from '../api/settings'
import { computeReading } from '../astro/compute'
import type { BirthInput } from '../astro/types'
import BirthForm from '../components/BirthForm'
import Logo from '../components/Logo'
import { useI18n } from '../i18n'
import { getFunnel, setFunnel } from '../lib/session'

export default function Landing() {
  const { t, lang } = useI18n()
  const nav = useNavigate()
  const settings = useStore(getSettings)
  const count = useStore(deliveredCount)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (birth: BirthInput) => {
    setBusy(true)
    setError(null)
    try {
      const [reading] = await Promise.all([
        computeReading(birth, getOrbs()),
        new Promise(r => setTimeout(r, 900)), // short suspense moment for the reveal
      ])
      setFunnel({ birth, reading })
      nav('/reading')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid items-center gap-10 pt-4 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-12">
      <section className="text-center lg:text-left">
        <Logo className="spin-slow mx-auto mb-6 h-20 w-20 opacity-90 lg:mx-0 lg:h-24 lg:w-24" />
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-gold-400">{t('landing.kicker')}</p>
        <h1 className="font-serif text-4xl font-semibold leading-[1.05] text-white sm:text-5xl lg:text-6xl">{t('landing.title')}</h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg lg:mx-0">{t('landing.sub')}</p>
        <ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-slate-400 lg:justify-start">
          {(['trust.precision', 'trust.tz', 'trust.dates'] as const).map(k => (
            <li key={k} className="flex items-center gap-1.5"><span className="text-gold-400">✦</span>{t(k)}</li>
          ))}
        </ul>
        {settings.showCounter && (
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-slate-200">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            {t('landing.counter', { n: count.toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB') })}
          </p>
        )}
      </section>

      <section className="card p-5 shadow-2xl shadow-black/30 sm:p-7">
        {settings.salesPaused && (
          <div className="mb-5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">
            <strong className="block">{t('paused.title')}</strong>
            {t('paused.body')}
          </div>
        )}
        <BirthForm initial={getFunnel()?.birth} submitting={busy} onSubmit={submit} />
        {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}
      </section>
    </div>
  )
}

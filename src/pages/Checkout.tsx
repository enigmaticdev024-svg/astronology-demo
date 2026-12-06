import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '../api/hooks'
import { createOrder, markPaid } from '../api/orders'
import { formatPrice, getSettings } from '../api/settings'
import { getText } from '../api/texts'
import { Spinner } from '../components/BirthForm'
import { useI18n } from '../i18n'
import { getFunnel } from '../lib/session'

export default function Checkout() {
  const { t, lang } = useI18n()
  const nav = useNavigate()
  const settings = useStore(getSettings)
  const funnel = getFunnel()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [card, setCard] = useState('4242 4242 4242 4242')
  const [exp, setExp] = useState('12 / 29')
  const [cvc, setCvc] = useState('123')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!funnel) return <Navigate to="/" replace />
  if (settings.salesPaused) return <Navigate to="/reading" replace />

  const n = funnel.reading.transits.filter(tr => getText(tr.key, lang)).length
  const price = formatPrice(settings, lang)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError(t('checkout.errEmail'))
    if (card.replace(/\D/g, '').length < 12 || !exp || !cvc) return setError(t('checkout.errCard'))
    setError(null)
    setBusy(true)
    const order = await createOrder({ email: email.trim(), name: name.trim(), lang, birth: funnel.birth, reading: funnel.reading })
    await markPaid(order.id)
    nav(`/success/${order.id}`)
  }

  return (
    <div className="mx-auto max-w-md pt-2">
      <h1 className="text-center font-serif text-4xl font-semibold text-white">{t('checkout.title')}</h1>
      <div className="card mt-6 flex items-center justify-between p-4">
        <span className="text-sm text-slate-300">{t('checkout.summary', { n })}</span>
        <span className="font-serif text-2xl font-semibold text-gold-300">{price}</span>
      </div>

      <form onSubmit={submit} className="card mt-4 space-y-4 p-5 sm:p-6">
        <div>
          <label className="label" htmlFor="co-email">{t('checkout.email')}</label>
          <input id="co-email" type="email" inputMode="email" autoComplete="email" className="input" value={email} onChange={e => setEmail(e.target.value)} />
          <p className="mt-1 text-xs text-slate-500">{t('checkout.emailHint')}</p>
        </div>
        <div>
          <label className="label" htmlFor="co-name">{t('checkout.name')}</label>
          <input id="co-name" className="input" autoComplete="given-name" value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="rounded-xl border border-white/10 bg-night-900/60 p-4">
          <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
            <span>🔒 {t('checkout.secure')}</span>
            <span className="flex gap-1">
              <span className="rounded bg-white/10 px-1.5 py-0.5 font-semibold">VISA</span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 font-semibold">MC</span>
            </span>
          </div>
          <label className="label" htmlFor="co-card">{t('checkout.card')}</label>
          <input id="co-card" className="input font-mono" inputMode="numeric" value={card} onChange={e => setCard(e.target.value)} />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <input aria-label={t('checkout.expiry')} placeholder={t('checkout.expiry')} className="input font-mono" value={exp} onChange={e => setExp(e.target.value)} />
            <input aria-label={t('checkout.cvc')} placeholder={t('checkout.cvc')} className="input font-mono" value={cvc} onChange={e => setCvc(e.target.value)} />
          </div>
        </div>
        <p className="rounded-lg bg-sky-400/10 px-3 py-2 text-xs text-sky-200">{t('checkout.demo')}</p>
        {error && <p className="text-sm text-rose-300">{error}</p>}
        <button className="btn-gold w-full text-lg" disabled={busy}>
          {busy ? <><Spinner /> {t('checkout.processing')}</> : t('checkout.pay', { price })}
        </button>
      </form>
    </div>
  )
}

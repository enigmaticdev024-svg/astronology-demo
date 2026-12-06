import { Link, Navigate, useParams } from 'react-router-dom'
import { useStore } from '../api/hooks'
import { getOrder } from '../api/orders'
import { useI18n } from '../i18n'

export default function Success() {
  const { id } = useParams()
  const { t } = useI18n()
  const order = useStore(() => getOrder(id!))
  if (!order) return <Navigate to="/" replace />
  const delivered = order.status === 'sent'

  return (
    <div className="mx-auto max-w-md pt-8 text-center">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-gold-400/40 bg-gold-400/10 text-4xl text-gold-300">✦</div>
      <h1 className="mt-6 font-serif text-4xl font-semibold text-white">{t('success.title', { name: order.name ? `, ${order.name}` : '' })}</h1>
      <p className="mt-3 text-slate-300">{t('success.body', { email: order.email })}</p>
      <p className="mt-1 text-sm text-slate-400">{delivered ? t('success.eta') : t('success.etaReview')}</p>
      <p className="mt-4 text-xs uppercase tracking-widest text-slate-500">{t('success.order', { n: `#${order.number}` })}</p>
      <div className="mt-8 flex flex-col gap-3">
        {delivered && (
          <button
            className="btn-gold"
            onClick={async () => (await import('../pdf/report')).downloadReport({ lang: order.lang, name: order.name, birth: order.birth, reading: order.reading, orderNumber: order.number })}
          >
            {t('success.download')}
          </button>
        )}
        <Link to="/" className="btn-ghost">{t('success.again')}</Link>
      </div>
    </div>
  )
}

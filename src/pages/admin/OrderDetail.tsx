import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../../api/hooks'
import { listMails } from '../../api/mail'
import { approveOrder, fulfil, getOrder, recalculateOrder, resendOrder, setFailed } from '../../api/orders'
import { formatLon } from '../../astro/natal'
import { ordinal } from '../../astro/ordinal'
import type { NatalPoint } from '../../astro/types'
import { Spinner } from '../../components/BirthForm'
import { fmtDateTime } from '../../lib/format'
import { downloadReport, openReport } from '../../pdf/report'
import TransitTable from './TransitTable'
import { PageTitle, StatusBadge } from './ui'

export default function OrderDetail() {
  const { id } = useParams()
  const order = useStore(() => getOrder(id!))
  const mails = useStore(() => listMails().filter(m => m.orderId === id))
  const [busy, setBusy] = useState<string | null>(null)
  const [resendTo, setResendTo] = useState('')

  if (!order) return <p>Order not found. <Link to="/admin/orders" className="text-indigo-600">Back</Link></p>

  const run = async (name: string, fn: () => Promise<unknown>) => {
    setBusy(name)
    try { await fn() } finally { setBusy(null) }
  }
  const reportInput = { lang: order.lang, name: order.name, birth: order.birth, reading: order.reading, orderNumber: order.number }
  const c = order.reading.chart
  const offH = c.offsetMinutes / 60

  return (
    <>
      <Link to="/admin/orders" className="text-sm text-indigo-600">← Orders</Link>
      <PageTitle
        title={`Order #${order.number}`}
        sub={<>{fmtDateTime(order.createdAt)} · <StatusBadge s={order.status} /></>}
        right={
          <div className="flex flex-wrap gap-2">
            {order.status === 'awaiting_approval' && (
              <button className="a-btn" disabled={!!busy} onClick={() => run('approve', () => approveOrder(order.id))}>
                {busy === 'approve' && <Spinner />} Approve & send to customer
              </button>
            )}
            {order.status === 'paid' && (
              <button className="a-btn" disabled={!!busy} onClick={() => run('fulfil', () => fulfil(order.id))}>{busy === 'fulfil' && <Spinner />} Create & send PDF</button>
            )}
            <button className="a-btn-2" onClick={() => openReport(reportInput)}>Preview PDF</button>
            <button className="a-btn-2" onClick={() => downloadReport(reportInput)}>Download PDF</button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="a-card p-4">
          <h2 className="mb-3 font-semibold">Customer</h2>
          <dl className="space-y-1.5 text-sm">
            <Row k="Email" v={order.email} />
            <Row k="Name" v={order.name || '—'} />
            <Row k="Language" v={order.lang.toUpperCase()} />
            <Row k="Amount" v={`€${(order.amountCents / 100).toFixed(2)}`} />
          </dl>
          <div className="mt-4 border-t border-slate-100 pt-4">
            <label className="mb-1 block text-sm font-medium text-slate-600">Resend PDF</label>
            <div className="flex gap-2">
              <input className="a-input" placeholder={order.email} value={resendTo} onChange={e => setResendTo(e.target.value)} />
              <button className="a-btn-2 shrink-0" disabled={!!busy || order.status === 'pending_payment'} onClick={() => run('resend', () => resendOrder(order.id, resendTo))}>
                {busy === 'resend' && <Spinner />} Resend
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-400">Leave empty to use the customer's email.</p>
          </div>
        </section>

        <section className="a-card p-4">
          <h2 className="mb-3 font-semibold">Birth data</h2>
          <dl className="space-y-1.5 text-sm">
            <Row k="Date" v={order.birth.date} />
            <Row k="Time" v={order.birth.time ?? 'unknown (12:00 used)'} />
            <Row k="Place" v={order.birth.place.name} />
            <Row k="Coordinates" v={`${order.birth.place.lat.toFixed(3)}, ${order.birth.place.lon.toFixed(3)}`} />
            <Row k="Time zone" v={`${order.birth.place.tz} (UTC${offH >= 0 ? '+' : ''}${offH})`} />
            <Row k="UTC" v={new Date(c.utcMs).toISOString().replace('T', ' ').slice(0, 16)} />
            <Row k="Houses" v={c.houseSystem ?? '— (no birth time)'} />
          </dl>
        </section>

        <section className="a-card p-4">
          <h2 className="mb-3 font-semibold">Natal positions</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            {(Object.entries(c.points) as [NatalPoint, number][]).map(([p, lon]) => (
              <div key={p} className="flex justify-between gap-2"><span className="text-slate-500">{p}</span><span className="font-mono text-xs">{formatLon(lon)}</span></div>
            ))}
          </div>
          {c.cusps && (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-slate-500">House cusps</summary>
              <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1">
                {c.cusps.map((x, i) => <div key={i} className="flex justify-between"><span className="text-slate-500">{ordinal(i + 1)}</span><span className="font-mono text-xs">{formatLon(x)}</span></div>)}
              </div>
            </details>
          )}
        </section>
      </div>

      <section className="a-card mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4">
          <div>
            <h2 className="font-semibold">Transits at {fmtDateTime(order.reading.nowMs)}</h2>
            {order.missingTexts.length > 0 && <p className="text-sm text-red-600">{order.missingTexts.length} transit(s) had no text in the library and were left out of the PDF.</p>}
          </div>
          <button className="a-btn-2" disabled={!!busy} onClick={() => run('recalc', () => recalculateOrder(order.id))}>
            {busy === 'recalc' && <Spinner />} Recalculate with current orbs
          </button>
        </div>
        <TransitTable transits={order.reading.transits} lang={order.lang} />
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="a-card p-4">
          <h2 className="mb-3 font-semibold">History</h2>
          <ol className="space-y-2 text-sm">
            {[...order.events].reverse().map((e, i) => (
              <li key={i} className="flex gap-3"><span className="w-36 shrink-0 text-xs text-slate-400">{fmtDateTime(e.at)}</span><span>{e.msg}</span></li>
            ))}
          </ol>
          {order.status !== 'failed' && order.status !== 'sent' && (
            <button className="mt-4 text-xs text-red-600 hover:underline" onClick={() => setFailed(order.id, 'manually by admin')}>Mark as failed</button>
          )}
        </section>
        <section className="a-card p-4">
          <h2 className="mb-3 font-semibold">Emails</h2>
          {!mails.length && <p className="text-sm text-slate-400">No emails yet (seeded demo orders have only history entries).</p>}
          <ul className="space-y-2 text-sm">
            {mails.map(m => (
              <li key={m.id} className="rounded-lg border border-slate-100 p-2">
                <div className="flex justify-between gap-2"><span className="font-medium">{m.to}</span><span className="text-xs text-slate-400">{fmtDateTime(m.at)}</span></div>
                <div className="text-slate-600">{m.subject}</div>
                <div className="text-xs text-slate-400">📎 {m.attachment} · {m.kind === 'owner-review' ? 'review copy to owner' : 'to customer'}</div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-slate-800">{v}</dd></div>
}

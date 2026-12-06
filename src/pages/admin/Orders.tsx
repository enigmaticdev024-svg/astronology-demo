import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../../api/hooks'
import { approveOrder, listOrders, STATUS_LABEL, type OrderStatus } from '../../api/orders'
import { getSettings } from '../../api/settings'
import { fmtDateTime } from '../../lib/format'
import { PageTitle, Stat, StatusBadge } from './ui'

const FILTERS: ('all' | OrderStatus)[] = ['all', 'awaiting_approval', 'sent', 'pending_payment', 'failed']

export default function Orders() {
  const orders = useStore(listOrders)
  const settings = useStore(getSettings)
  const nav = useNavigate()
  const [filter, setFilter] = useState<'all' | OrderStatus>('all')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  const shown = orders.filter(o =>
    (filter === 'all' || o.status === filter) &&
    (!q || `${o.email} ${o.name} ${o.number}`.toLowerCase().includes(q.toLowerCase())))
  const paid = orders.filter(o => o.status !== 'pending_payment')
  const revenue = paid.reduce((s, o) => s + o.amountCents, 0) / 100
  const awaiting = orders.filter(o => o.status === 'awaiting_approval')

  const approveAll = async () => {
    for (const o of awaiting) { setBusy(o.id); await approveOrder(o.id) }
    setBusy(null)
  }

  return (
    <>
      <PageTitle
        title="Orders"
        sub={settings.approvalMode ? 'Approval mode is ON — PDFs go to you first, then to the customer after approval.' : 'Approval mode is OFF — PDFs are emailed to customers automatically.'}
        right={awaiting.length > 0 && <button className="a-btn" disabled={!!busy} onClick={approveAll}>Approve all ({awaiting.length})</button>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Orders" value={orders.length} />
        <Stat label="Awaiting approval" value={awaiting.length} />
        <Stat label="Sent" value={orders.filter(o => o.status === 'sent').length} />
        <Stat label="Revenue" value={`€${revenue.toFixed(2)}`} hint="simulated payments" />
      </div>

      <div className="a-card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3">
          {FILTERS.map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${filter === f ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              {f === 'all' ? 'All' : STATUS_LABEL[f]} ({f === 'all' ? orders.length : orders.filter(o => o.status === f).length})
            </button>
          ))}
          <input className="a-input ml-auto max-w-60" placeholder="Search email / #" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr><th>#</th><th>Date</th><th>Customer</th><th>Birth</th><th>Transits</th><th>Status</th><th></th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map(o => (
                <tr key={o.id} className="cursor-pointer hover:bg-slate-50" onClick={() => nav(o.id)}>
                  <td className="font-mono text-slate-500">{o.number}</td>
                  <td className="whitespace-nowrap">{fmtDateTime(o.createdAt)}</td>
                  <td>
                    <div className="font-medium text-slate-800">{o.email}</div>
                    <div className="text-xs text-slate-500">{o.name || '—'} · {o.lang.toUpperCase()}</div>
                  </td>
                  <td className="whitespace-nowrap text-slate-600">
                    {o.birth.date} {o.birth.time ?? <span className="text-xs text-amber-700">no time</span>}
                    <div className="text-xs text-slate-500">{o.birth.place.name}</div>
                  </td>
                  <td>
                    {o.reading.transits.length}
                    {o.missingTexts.length > 0 && <span className="ml-1.5 rounded bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-700">{o.missingTexts.length} missing</span>}
                  </td>
                  <td><StatusBadge s={o.status} /></td>
                  <td className="text-right" onClick={e => e.stopPropagation()}>
                    {o.status === 'awaiting_approval' && (
                      <button className="a-btn px-2.5 py-1 text-xs" disabled={busy === o.id} onClick={async () => { setBusy(o.id); await approveOrder(o.id); setBusy(null) }}>
                        Approve & send
                      </button>
                    )}
                    {o.status !== 'awaiting_approval' && <Link to={o.id} className="text-xs font-medium text-indigo-600">Open →</Link>}
                  </td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={7} className="py-10 text-center text-slate-400">No orders</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

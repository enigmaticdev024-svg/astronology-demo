import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../api/hooks'
import { listMails, type Mail } from '../../api/mail'
import { getOrder } from '../../api/orders'
import { fmtDateTime } from '../../lib/format'
import { openReport } from '../../pdf/report'
import { PageTitle } from './ui'

export default function Outbox() {
  const mails = useStore(listMails)
  const [open, setOpen] = useState<Mail | null>(null)

  const openPdf = (m: Mail) => {
    const o = getOrder(m.orderId)
    if (o) openReport({ lang: o.lang, name: o.name, birth: o.birth, reading: o.reading, orderNumber: o.number })
  }

  return (
    <>
      <PageTitle title="Outbox" sub="Simulated email delivery. In production: transactional email provider with the PDF attached." />
      <div className="grid gap-4 lg:grid-cols-[1fr_420px]">
        <div className="a-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50"><tr><th>Sent</th><th>To</th><th>Subject</th><th>Type</th><th></th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {mails.map(m => (
                <tr key={m.id} className={`cursor-pointer hover:bg-slate-50 ${open?.id === m.id ? 'bg-indigo-50/50' : ''}`} onClick={() => setOpen(m)}>
                  <td className="whitespace-nowrap text-slate-500">{fmtDateTime(m.at)}</td>
                  <td className="font-medium">{m.to}</td>
                  <td>{m.subject}</td>
                  <td>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${m.kind === 'owner-review' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                      {m.kind === 'owner-review' ? 'Review (owner)' : 'Customer'}
                    </span>
                  </td>
                  <td><button className="text-xs font-medium text-indigo-600" onClick={e => { e.stopPropagation(); openPdf(m) }}>📎 PDF</button></td>
                </tr>
              ))}
              {!mails.length && <tr><td colSpan={5} className="py-10 text-center text-slate-400">No emails sent yet. Place an order on the customer site.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="a-card p-4">
          {!open && <p className="text-sm text-slate-400">Select an email to preview it.</p>}
          {open && (
            <div className="text-sm">
              <div className="space-y-1 border-b border-slate-100 pb-3">
                <div><span className="text-slate-500">To:</span> {open.to}</div>
                <div><span className="text-slate-500">Subject:</span> <strong>{open.subject}</strong></div>
                <div><span className="text-slate-500">Date:</span> {fmtDateTime(open.at)}</div>
              </div>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-slate-700">{open.body}</pre>
              <button className="a-btn-2 mt-4" onClick={() => openPdf(open)}>📎 {open.attachment}</button>
              <Link to={`/admin/orders/${open.orderId}`} className="ml-3 text-indigo-600">Open order →</Link>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

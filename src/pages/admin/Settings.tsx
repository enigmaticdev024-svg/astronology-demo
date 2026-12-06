import { useState } from 'react'
import { useStore } from '../../api/hooks'
import { deliveredCount } from '../../api/orders'
import { getSettings, updateSettings } from '../../api/settings'
import { clearAll } from '../../api/storage'
import { PageTitle, Toggle } from './ui'

export default function Settings() {
  const s = useStore(getSettings)
  const count = useStore(deliveredCount)
  const [price, setPrice] = useState((s.priceCents / 100).toFixed(2))
  const [owner, setOwner] = useState(s.ownerEmail)
  const [base, setBase] = useState(String(s.counterBase))
  const [pw, setPw] = useState('')

  return (
    <>
      <PageTitle title="Settings" />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="a-card divide-y divide-slate-100 px-4">
          <Toggle
            label="Approval mode"
            checked={s.approvalMode}
            onChange={v => updateSettings({ approvalMode: v })}
            desc={<>ON: every PDF is first emailed to <strong>{s.ownerEmail}</strong> and must be approved in Orders. OFF: PDFs go to customers automatically right after payment.</>}
          />
          <Toggle
            label="Pause sales"
            checked={s.salesPaused}
            onChange={v => updateSettings({ salesPaused: v })}
            desc="Customers can still see the free preview, but checkout is disabled and a notice is shown."
          />
          <Toggle
            label="Show order counter"
            checked={s.showCounter}
            onChange={v => updateSettings({ showCounter: v })}
            desc={<>Shows "{count.toLocaleString()} readings delivered" on the landing page.</>}
          />
          <div className="py-3">
            <label className="mb-1 block text-sm font-medium text-slate-700">Counter start value</label>
            <div className="flex gap-2">
              <input type="number" className="a-input max-w-40" value={base} onChange={e => setBase(e.target.value)} />
              <button className="a-btn-2" onClick={() => updateSettings({ counterBase: Number(base) || 0 })}>Save</button>
            </div>
            <p className="mt-1 text-xs text-slate-400">Counter = start value + orders with status "Sent".</p>
          </div>
        </section>

        <section className="a-card space-y-4 p-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Price (EUR)</label>
            <div className="flex gap-2">
              <input className="a-input max-w-40" inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} />
              <button className="a-btn-2" onClick={() => updateSettings({ priceCents: Math.round(parseFloat(price.replace(',', '.')) * 100) || 0 })}>Save</button>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Owner email (receives PDFs for approval)</label>
            <div className="flex gap-2">
              <input className="a-input" value={owner} onChange={e => setOwner(e.target.value)} />
              <button className="a-btn-2" onClick={() => updateSettings({ ownerEmail: owner.trim() })}>Save</button>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Change admin password</label>
            <div className="flex gap-2">
              <input type="password" className="a-input" placeholder="new password" value={pw} onChange={e => setPw(e.target.value)} />
              <button className="a-btn-2" disabled={pw.length < 4} onClick={() => { updateSettings({ adminPassword: pw }); setPw('') }}>Save</button>
            </div>
            <p className="mt-1 text-xs text-slate-400">Prototype only — in production the password is hashed and checked on the server.</p>
          </div>
          <div className="rounded-lg border border-red-200 bg-red-50 p-3">
            <h3 className="text-sm font-semibold text-red-800">Reset prototype</h3>
            <p className="text-xs text-red-700">Deletes all orders, emails, settings and orbs from this browser and reloads demo data.</p>
            <button className="mt-2 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700"
              onClick={() => { if (confirm('Reset all prototype data?')) { clearAll(); location.reload() } }}>
              Reset all data
            </button>
          </div>
        </section>
      </div>
    </>
  )
}

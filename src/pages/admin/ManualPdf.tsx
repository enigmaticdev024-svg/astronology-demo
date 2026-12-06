import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createOrder, fulfil } from '../../api/orders'
import { getOrbs } from '../../api/settings'
import { computeReading, type Reading } from '../../astro/compute'
import type { BirthInput } from '../../astro/types'
import BirthForm, { Spinner } from '../../components/BirthForm'
import type { Lang } from '../../i18n/dict'
import { downloadReport, openReport } from '../../pdf/report'
import TransitTable from './TransitTable'
import { PageTitle } from './ui'

const toLocalInput = (ms: number) => {
  const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60000)
  return d.toISOString().slice(0, 16)
}

/** JD: "create a PDF manually" — calculate any birth chart, pick transits, download or send. */
export default function ManualPdf() {
  const nav = useNavigate()
  const [lang, setLang] = useState<Lang>('de')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [when, setWhen] = useState(toLocalInput(Date.now()))
  const [birth, setBirth] = useState<BirthInput | null>(null)
  const [reading, setReading] = useState<Reading | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState<string | null>(null)

  const calc = async (b: BirthInput) => {
    setBusy('calc')
    const r = await computeReading(b, getOrbs(), new Date(when).getTime())
    setBirth(b)
    setReading(r)
    setSelected(new Set(r.transits.map(t => t.key)))
    setBusy(null)
  }

  const filtered = reading && { ...reading, transits: reading.transits.filter(t => selected.has(t.key)) }
  const input = filtered && birth ? { lang, name, birth, reading: filtered } : null

  const send = async () => {
    if (!input || !/^\S+@\S+\.\S+$/.test(email)) return alert('Enter a valid customer email first.')
    setBusy('send')
    const o = await createOrder({ email, name, lang, birth: input.birth, reading: input.reading })
    await fulfil(o.id)
    setBusy(null)
    nav(`/admin/orders/${o.id}`)
  }

  return (
    <>
      <PageTitle title="Create PDF manually" sub="Calculate any chart, choose which transits to include, then download the PDF or send it as an order." />
      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <section className="a-card space-y-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-600">Name</label>
              <input className="a-input" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-600">PDF language</label>
              <select className="a-input" value={lang} onChange={e => setLang(e.target.value as Lang)}>
                <option value="de">Deutsch</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-600">Customer email (for sending)</label>
            <input className="a-input" type="email" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-600">Transits as of</label>
            <input className="a-input" type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} />
          </div>
          <hr className="border-slate-100" />
          <BirthForm variant="admin" submitting={busy === 'calc'} submitLabel="Calculate transits" onSubmit={calc} />
        </section>

        <section className="a-card min-w-0">
          {!reading && <p className="p-8 text-center text-slate-400">Enter birth data to calculate transits.</p>}
          {reading && input && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4">
                <span className="text-sm text-slate-600">{selected.size} of {reading.transits.length} transits selected</span>
                <div className="flex flex-wrap gap-2">
                  <button className="a-btn-2" onClick={() => openReport(input)}>Preview</button>
                  <button className="a-btn-2" onClick={() => downloadReport(input)}>Download PDF</button>
                  <button className="a-btn" disabled={!!busy} onClick={send}>{busy === 'send' && <Spinner />} Create order & send</button>
                </div>
              </div>
              <TransitTable
                transits={reading.transits}
                lang={lang}
                selected={selected}
                onToggle={k => setSelected(s => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n })}
              />
            </>
          )}
        </section>
      </div>
    </>
  )
}

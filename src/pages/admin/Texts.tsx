import { useMemo, useState } from 'react'
import { useStore } from '../../api/hooks'
import { getLibrary, getSyncInfo, missingKeys, syncFromDrive } from '../../api/texts'
import { Spinner } from '../../components/BirthForm'
import type { Lang } from '../../data/texts'
import { fmtDateTime } from '../../lib/format'
import { PageTitle, Stat } from './ui'

export default function Texts() {
  const info = useStore(getSyncInfo)
  const [syncing, setSyncing] = useState(false)
  const [q, setQ] = useState('')
  const [lang, setLang] = useState<Lang>('de')
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [tab, setTab] = useState<'library' | 'missing'>('library')

  const library = useMemo(() => getLibrary(), [info.lastSync])
  const missing = useMemo(() => missingKeys(), [info.lastSync])
  const filtered = library.filter(e => !q || `${e.key} ${e[lang].title}`.toLowerCase().includes(q.toLowerCase()))
  const handwritten = library.filter(e => e.handwritten).length

  return (
    <>
      <PageTitle
        title="Text library"
        sub={<>Source: Google Drive folder <code className="rounded bg-slate-100 px-1">/Transits</code> (simulated). Texts are matched by document name, e.g. "Saturn square Sun".</>}
        right={
          <button className="a-btn" disabled={syncing} onClick={async () => { setSyncing(true); await syncFromDrive(); setSyncing(false) }}>
            {syncing ? <><Spinner /> Syncing…</> : '⟳ Sync from Google Drive'}
          </button>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Texts in library" value={library.length} />
        <Stat label="Hand-written" value={handwritten} hint="rest are placeholders" />
        <Stat label="Missing" value={<span className={missing.length ? 'text-red-600' : ''}>{missing.length}</span>} />
        <Stat label="Last sync" value={<span className="text-base">{info.lastSync ? fmtDateTime(info.lastSync) : 'never'}</span>} />
      </div>

      <div className="a-card">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3">
          {(['library', 'missing'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`rounded-full px-3 py-1 text-xs font-semibold ${tab === t ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'}`}>
              {t === 'library' ? `Library (${library.length})` : `Missing (${missing.length})`}
            </button>
          ))}
          {tab === 'library' && (
            <>
              <input className="a-input ml-auto max-w-64" placeholder="Search key or title…" value={q} onChange={e => setQ(e.target.value)} />
              <select className="a-input w-auto" value={lang} onChange={e => setLang(e.target.value as Lang)}>
                <option value="de">DE</option><option value="en">EN</option>
              </select>
            </>
          )}
        </div>

        {tab === 'missing' && (
          <div className="p-4">
            <p className="mb-3 text-sm text-slate-600">These transits can be calculated but have no document in Drive. They are left out of PDFs and flagged on orders.</p>
            <div className="flex flex-wrap gap-1.5">
              {missing.map(k => <code key={k} className="rounded bg-red-50 px-2 py-1 text-xs text-red-700">{k}</code>)}
            </div>
          </div>
        )}

        {tab === 'library' && (
          <ul className="max-h-[65vh] divide-y divide-slate-100 overflow-auto">
            {filtered.slice(0, 300).map(e => (
              <li key={e.key}>
                <button className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-slate-50" onClick={() => setOpenKey(openKey === e.key ? null : e.key)}>
                  <code className="w-64 shrink-0 text-xs text-slate-500">{e.key}</code>
                  <span className="flex-1">
                    <span className="font-medium text-slate-800">{e[lang].title}</span>
                    <span className="block text-sm text-slate-500">{e[lang].core}</span>
                  </span>
                  {e.handwritten
                    ? <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">AUTHOR</span>
                    : <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">PLACEHOLDER</span>}
                </button>
                {openKey === e.key && (
                  <div className="bg-slate-50 px-4 py-3 text-sm">
                    <div className="mb-2 text-xs text-slate-400">📄 {e.doc}</div>
                    <p className="whitespace-pre-line text-slate-700">{e[lang].full}</p>
                  </div>
                )}
              </li>
            ))}
            {filtered.length > 300 && <li className="p-3 text-center text-xs text-slate-400">Showing 300 of {filtered.length} — refine your search</li>}
          </ul>
        )}
      </div>
    </>
  )
}

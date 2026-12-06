import { useEffect, useRef, useState } from 'react'
import { searchPlaces } from '../api/geocode'
import type { Place } from '../astro/types'

interface Props {
  value: Place | null
  onChange: (p: Place | null) => void
  lang: string
  placeholder: string
  searchingLabel: string
  noneLabel: string
  inputClass?: string
  id?: string
}

/** City autocomplete. Selecting a result also gives coordinates + IANA time zone. */
export default function PlaceInput({ value, onChange, lang, placeholder, searchingLabel, noneLabel, inputClass = 'input', id }: Props) {
  const [q, setQ] = useState(value?.name ?? '')
  const [results, setResults] = useState<Place[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [active, setActive] = useState(0)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => { if (value) setQ(value.name) }, [value])

  useEffect(() => {
    if (value && q === value.name) return
    if (q.trim().length < 2) { setResults([]); return }
    setLoading(true)
    const h = setTimeout(async () => {
      const r = await searchPlaces(q, lang)
      setResults(r)
      setActive(0)
      setLoading(false)
    }, 250)
    return () => clearTimeout(h)
  }, [q, lang, value])

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const pick = (p: Place) => { onChange(p); setQ(p.name); setOpen(false) }

  return (
    <div ref={boxRef} className="relative">
      <input
        id={id}
        className={inputClass}
        value={q}
        placeholder={placeholder}
        autoComplete="off"
        onChange={e => { setQ(e.target.value); setOpen(true); if (value) onChange(null) }}
        onFocus={() => setOpen(true)}
        onKeyDown={e => {
          if (!open || !results.length) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, results.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
          if (e.key === 'Enter') { e.preventDefault(); pick(results[active]) }
        }}
      />
      {value && <div className="mt-1 text-xs text-slate-500">{value.lat.toFixed(2)}°, {value.lon.toFixed(2)}° · {value.tz}</div>}
      {open && !value && q.trim().length >= 2 && (
        <ul className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-white/15 bg-night-800 py-1 text-sm text-slate-100 shadow-2xl">
          {loading && <li className="px-4 py-2.5 text-slate-400">{searchingLabel}</li>}
          {!loading && !results.length && <li className="px-4 py-2.5 text-slate-400">{noneLabel}</li>}
          {!loading && results.map((r, i) => (
            <li key={`${r.name}-${r.lat}`}>
              <button
                type="button"
                onMouseDown={e => { e.preventDefault(); pick(r) }}
                className={`block w-full px-4 py-2.5 text-left ${i === active ? 'bg-white/10' : 'hover:bg-white/5'}`}
              >
                {r.name}
                <span className="ml-2 text-xs text-slate-400">{r.tz}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

import { useState, type FormEvent } from 'react'
import type { BirthInput, Place } from '../astro/types'
import { useI18n } from '../i18n'
import PlaceInput from './PlaceInput'

interface Props {
  initial?: BirthInput | null
  submitting?: boolean
  submitLabel?: string
  onSubmit: (b: BirthInput) => void
  variant?: 'dark' | 'admin'
}

export default function BirthForm({ initial, submitting, submitLabel, onSubmit, variant = 'dark' }: Props) {
  const { t, lang } = useI18n()
  const [date, setDate] = useState(initial?.date ?? '')
  const [time, setTime] = useState(initial?.time ?? '')
  const [noTime, setNoTime] = useState(initial ? initial.time === null : false)
  const [place, setPlace] = useState<Place | null>(initial?.place ?? null)
  const [error, setError] = useState<string | null>(null)

  const admin = variant === 'admin'
  const inputCls = admin ? 'a-input' : 'input'
  const labelCls = admin ? 'mb-1 block text-sm font-medium text-slate-600' : 'label'

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!date) return setError(t('form.errDate'))
    if (!noTime && !time) return setError(t('form.errTime'))
    if (!place) return setError(t('form.errPlace'))
    setError(null)
    onSubmit({ date, time: noTime ? null : time, place })
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="bf-date">{t('form.date')}</label>
          <input id="bf-date" type="date" className={inputCls} value={date} max="2100-12-31" min="1900-01-01" onChange={e => setDate(e.target.value)} />
        </div>
        <div>
          <label className={labelCls} htmlFor="bf-time">{t('form.time')}</label>
          <input id="bf-time" type="time" className={`${inputCls} disabled:opacity-40`} value={noTime ? '' : time} disabled={noTime} onChange={e => setTime(e.target.value)} />
        </div>
      </div>
      <label className={`flex cursor-pointer items-start gap-3 text-sm ${admin ? 'text-slate-600' : 'text-slate-300'}`}>
        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-amber-400" checked={noTime} onChange={e => setNoTime(e.target.checked)} />
        <span>
          {t('form.timeUnknown')}
          {noTime && <span className={`mt-1 block text-xs ${admin ? 'text-slate-500' : 'text-slate-400'}`}>{t('form.timeHint')}</span>}
        </span>
      </label>
      <div>
        <label className={labelCls} htmlFor="bf-place">{t('form.place')}</label>
        <PlaceInput
          id="bf-place"
          value={place}
          onChange={setPlace}
          lang={lang}
          placeholder={t('form.placePh')}
          searchingLabel={t('form.placeSearching')}
          noneLabel={t('form.placeNone')}
          inputClass={inputCls}
        />
      </div>
      {error && <p className={`text-sm ${admin ? 'text-red-600' : 'text-rose-300'}`}>{error}</p>}
      <button type="submit" disabled={submitting} className={admin ? 'a-btn w-full' : 'btn-gold w-full text-lg'}>
        {submitting ? <><Spinner /> {t('form.calculating')}</> : submitLabel ?? t('form.submit')}
      </button>
    </form>
  )
}

export function Spinner({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={`${className} animate-spin`} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

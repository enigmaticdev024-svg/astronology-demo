import { getText } from '../../api/texts'
import type { TransitResult } from '../../astro/types'
import type { Lang } from '../../i18n/dict'
import { fmtDate } from '../../lib/format'

interface Props {
  transits: TransitResult[]
  lang: Lang
  selected?: Set<string>
  onToggle?: (key: string) => void
}

/** Admin view of the calculated transits — here planet names ARE shown (internal). */
export default function TransitTable({ transits, lang, selected, onToggle }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50">
          <tr>
            {onToggle && <th></th>}
            <th>Transit (text key)</th><th>Start (first entry)</th><th>End (last exit)</th><th>Passes</th><th>Exact</th><th>Text</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {transits.map(tr => {
            const text = getText(tr.key, lang)
            return (
              <tr key={tr.key} className={selected && !selected.has(tr.key) ? 'opacity-40' : ''}>
                {onToggle && (
                  <td><input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={selected?.has(tr.key)} onChange={() => onToggle(tr.key)} /></td>
                )}
                <td>
                  <div className="font-medium text-slate-800">{tr.key}</div>
                  <div className="text-xs text-slate-400">{tr.kind === 'aspect' ? `orb ${tr.orb}°` : 'Placidus house'}</div>
                </td>
                <td className="whitespace-nowrap">{tr.openStart && '≤ '}{fmtDate(tr.start, 'en', tr.withTime)}</td>
                <td className="whitespace-nowrap">{tr.openEnd && '≥ '}{fmtDate(tr.end, 'en', tr.withTime)}</td>
                <td className="text-center">
                  {tr.passes.length}
                  {tr.passes.length > 1 && <span className="ml-1 rounded bg-violet-50 px-1 text-[10px] font-semibold text-violet-700">R</span>}
                </td>
                <td className="whitespace-nowrap text-xs text-slate-600">{tr.exact.map(e => fmtDate(e, 'en', tr.withTime)).join(', ') || '—'}</td>
                <td className="max-w-64">
                  {text
                    ? <span className="text-slate-700">{text.title}</span>
                    : <span className="rounded bg-red-50 px-1.5 py-0.5 text-xs font-semibold text-red-700">missing in Drive</span>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

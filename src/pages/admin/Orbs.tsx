import { useState } from 'react'
import { useStore } from '../../api/hooks'
import { getOrbs, saveOrbs } from '../../api/settings'
import { buildOrbTable, DEFAULT_ASPECT_ORB, DEFAULT_ORBS, DEFAULT_PLANET_FACTOR, DEFAULT_POINT_FACTOR, type OrbTable } from '../../astro/orbs'
import { ASPECTS, NATAL_POINTS, TRANSIT_PLANETS, type Aspect, type Planet } from '../../astro/types'
import { PageTitle } from './ui'

const clone = (t: OrbTable): OrbTable => JSON.parse(JSON.stringify(t))

export default function Orbs() {
  const saved = useStore(getOrbs)
  const [draft, setDraft] = useState<OrbTable>(() => clone(saved))
  const [planet, setPlanet] = useState<Planet>('Saturn')
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [aspectBase, setAspectBase] = useState({ ...DEFAULT_ASPECT_ORB })
  const [planetFactor, setPlanetFactor] = useState({ ...DEFAULT_PLANET_FACTOR })
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved)

  const set = (a: Aspect, n: (typeof NATAL_POINTS)[number], v: number) =>
    setDraft(d => { const c = clone(d); c[planet][a][n] = v; return c })
  const setColumn = (a: Aspect, v: number) =>
    setDraft(d => { const c = clone(d); for (const n of NATAL_POINTS) c[planet][a][n] = v; return c })

  const save = async () => { setState('saving'); await saveOrbs(draft); setState('saved'); setTimeout(() => setState('idle'), 1500) }

  return (
    <>
      <PageTitle
        title="Orbs"
        sub="Orb in degrees for each transiting planet × aspect × natal point. Set 0 to disable a combination. Changes apply to all new calculations."
        right={
          <div className="flex gap-2">
            <button className="a-btn-2" onClick={() => setDraft(clone(DEFAULT_ORBS))}>Reset to defaults</button>
            <button className="a-btn" disabled={!dirty || state === 'saving'} onClick={save}>{state === 'saved' ? '✓ Saved' : state === 'saving' ? 'Saving…' : 'Save changes'}</button>
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <section className="a-card min-w-0">
          <div className="flex gap-1 overflow-x-auto border-b border-slate-200 p-2">
            {TRANSIT_PLANETS.map(p => (
              <button key={p} onClick={() => setPlanet(p)} className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ${planet === p ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{p}</button>
            ))}
          </div>
          <div className="overflow-x-auto p-2">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th>Transiting {planet} → natal</th>
                  {ASPECTS.map(a => <th key={a} className="text-center capitalize">{a}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="bg-slate-50">
                  <td className="text-xs text-slate-500">set whole column</td>
                  {ASPECTS.map(a => (
                    <td key={a} className="text-center">
                      <input type="number" step="0.5" min="0" max="15" placeholder="all" className="a-input w-20 text-center" onKeyDown={e => {
                        if (e.key === 'Enter') { setColumn(a, Number((e.target as HTMLInputElement).value)); (e.target as HTMLInputElement).value = '' }
                      }} />
                    </td>
                  ))}
                </tr>
                {NATAL_POINTS.map(n => (
                  <tr key={n}>
                    <td className="font-medium text-slate-700">{n}{(n === 'Moon' || n === 'Ascendant' || n === 'MC') && <span className="ml-1 text-xs font-normal text-slate-400">(needs birth time)</span>}</td>
                    {ASPECTS.map(a => {
                      const v = draft[planet][a][n]
                      const changed = v !== DEFAULT_ORBS[planet][a][n]
                      return (
                        <td key={a} className="text-center">
                          <input
                            type="number" step="0.1" min="0" max="15"
                            className={`a-input w-20 text-center ${v === 0 ? 'text-slate-300' : ''} ${changed ? 'border-indigo-400 bg-indigo-50' : ''}`}
                            value={v}
                            onChange={e => set(a, n, Math.max(0, Number(e.target.value)))}
                          />
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="px-3 py-2 text-xs text-slate-400">Highlighted cells differ from the default. Press Enter in "set whole column" to apply a value to all natal points.</p>
          </div>
        </section>

        <section className="a-card space-y-4 p-4">
          <div>
            <h2 className="font-semibold">Quick formula</h2>
            <p className="text-sm text-slate-500">orb = aspect base × planet factor × natal point factor. Overwrites the whole table (not saved until you click Save).</p>
          </div>
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase text-slate-500">Aspect base (°)</h3>
            {ASPECTS.map(a => (
              <div key={a} className="flex items-center justify-between py-0.5 text-sm">
                <span className="capitalize">{a}</span>
                <input type="number" step="0.5" className="a-input w-20 text-center" value={aspectBase[a]} onChange={e => setAspectBase(s => ({ ...s, [a]: Number(e.target.value) }))} />
              </div>
            ))}
          </div>
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase text-slate-500">Planet factor</h3>
            <div className="grid grid-cols-2 gap-x-3">
              {TRANSIT_PLANETS.map(p => (
                <div key={p} className="flex items-center justify-between py-0.5 text-sm">
                  <span>{p}</span>
                  <input type="number" step="0.1" className="a-input w-16 text-center" value={planetFactor[p]} onChange={e => setPlanetFactor(s => ({ ...s, [p]: Number(e.target.value) }))} />
                </div>
              ))}
            </div>
          </div>
          <button className="a-btn-2 w-full" onClick={() => setDraft(buildOrbTable(aspectBase, planetFactor, DEFAULT_POINT_FACTOR))}>Apply formula to table</button>
        </section>
      </div>
    </>
  )
}

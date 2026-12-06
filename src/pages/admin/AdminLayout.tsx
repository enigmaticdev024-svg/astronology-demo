import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useStore } from '../../api/hooks'
import { seedDemoOrders } from '../../api/orders'
import { getSettings, updateSettings } from '../../api/settings'
import Logo from '../../components/Logo'
import { Spinner } from '../../components/BirthForm'

const AUTH_KEY = 'astro-proto:admin-auth'

const NAV = [
  ['orders', 'Orders'],
  ['manual', 'Manual PDF'],
  ['outbox', 'Outbox'],
  ['texts', 'Texts'],
  ['orbs', 'Orbs'],
  ['settings', 'Settings'],
] as const

export default function AdminLayout() {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(AUTH_KEY) === '1')
  const [seeding, setSeeding] = useState(false)
  const settings = useStore(getSettings)

  useEffect(() => {
    if (!authed) return
    setSeeding(true)
    seedDemoOrders().finally(() => setSeeding(false))
  }, [authed])

  if (!authed) return <Login onOk={() => { sessionStorage.setItem(AUTH_KEY, '1'); setAuthed(true) }} />

  return (
    <div className="admin">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/admin" className="flex items-center gap-2 font-semibold">
            <span className="rounded-md bg-night-900 p-1"><Logo className="h-6 w-6" /></span>
            Admin
          </Link>
          <nav className="-mx-1 flex flex-1 gap-1 overflow-x-auto text-sm">
            {NAV.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `whitespace-nowrap rounded-md px-3 py-1.5 font-medium ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2 text-xs">
            <QuickToggle on={!settings.salesPaused} onLabel="Sales live" offLabel="Sales paused" onClick={() => updateSettings({ salesPaused: !settings.salesPaused })} />
            <QuickToggle on={settings.approvalMode} onLabel="Approval: on" offLabel="Approval: off" onClick={() => updateSettings({ approvalMode: !settings.approvalMode })} neutral />
            <Link to="/" className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100">View site ↗</Link>
            <button className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100" onClick={() => { sessionStorage.removeItem(AUTH_KEY); setAuthed(false) }}>Log out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        {seeding ? (
          <div className="flex items-center gap-2 text-slate-500"><Spinner /> Preparing demo orders (calculating transits)…</div>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  )
}

function QuickToggle({ on, onLabel, offLabel, onClick, neutral }: { on: boolean; onLabel: string; offLabel: string; onClick: () => void; neutral?: boolean }) {
  const cls = on
    ? neutral ? 'border-indigo-200 bg-indigo-50 text-indigo-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : neutral ? 'border-slate-200 bg-slate-50 text-slate-600' : 'border-amber-300 bg-amber-50 text-amber-800'
  return (
    <button onClick={onClick} className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-semibold ${cls}`} title="Click to toggle">
      <span className={`h-1.5 w-1.5 rounded-full ${on ? (neutral ? 'bg-indigo-500' : 'bg-emerald-500') : neutral ? 'bg-slate-400' : 'bg-amber-500'}`} />
      {on ? onLabel : offLabel}
    </button>
  )
}

function Login({ onOk }: { onOk: () => void }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (pw === getSettings().adminPassword) onOk()
    else setErr(true)
  }
  return (
    <div className="admin flex items-center justify-center p-4">
      <form onSubmit={submit} className="a-card w-full max-w-sm space-y-4 p-6">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-night-900 p-1.5"><Logo className="h-7 w-7" /></span>
          <h1 className="text-lg font-semibold">Admin login</h1>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-600" htmlFor="pw">Password</label>
          <input id="pw" type="password" autoFocus className="a-input" value={pw} onChange={e => { setPw(e.target.value); setErr(false) }} />
          {err && <p className="mt-1 text-sm text-red-600">Wrong password</p>}
        </div>
        <button className="a-btn w-full">Log in</button>
        <p className="text-center text-xs text-slate-400">Demo password: <code className="rounded bg-slate-100 px-1">admin</code></p>
      </form>
    </div>
  )
}

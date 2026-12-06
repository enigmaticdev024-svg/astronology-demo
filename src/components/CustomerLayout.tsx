import { Link, Outlet } from 'react-router-dom'
import { useI18n } from '../i18n'
import LangToggle from './LangToggle'
import Logo from './Logo'

export default function CustomerLayout() {
  const { t } = useI18n()
  return (
    <div className="sky relative flex min-h-screen flex-col">
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <Logo className="h-8 w-8" />
          <span className="font-serif text-2xl font-semibold tracking-wide text-gold-300">{t('brand')}</span>
        </Link>
        <LangToggle />
      </header>
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-5 pb-28 sm:pb-16">
        <Outlet />
      </main>
      <footer className="relative z-10 px-5 py-6 text-center text-xs text-slate-500">
        {t('footer.note')} · <Link to="/admin" className="underline hover:text-slate-300">Admin</Link>
      </footer>
    </div>
  )
}

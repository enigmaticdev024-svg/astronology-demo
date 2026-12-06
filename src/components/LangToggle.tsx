import { useI18n, type Lang } from '../i18n'

export default function LangToggle() {
  const { lang, setLang } = useI18n()
  return (
    <div className="flex rounded-full border border-white/15 bg-white/5 p-0.5 text-xs font-semibold">
      {(['en', 'de'] as Lang[]).map(l => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`rounded-full px-3 py-1.5 uppercase transition ${lang === l ? 'bg-gold-400 text-night-950' : 'text-slate-300 hover:text-white'}`}
        >
          {l}
        </button>
      ))}
    </div>
  )
}

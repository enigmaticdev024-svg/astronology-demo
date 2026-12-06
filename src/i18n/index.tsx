import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { translate, type DictKey, type Lang } from './dict'

export type { Lang } from './dict'

interface Ctx { lang: Lang; setLang: (l: Lang) => void; t: (k: DictKey, v?: Record<string, string | number>) => string }
const I18nCtx = createContext<Ctx | null>(null)

const initialLang = (): Lang => {
  const saved = localStorage.getItem('astro-proto:lang')
  if (saved === 'en' || saved === 'de') return saved
  return navigator.language?.toLowerCase().startsWith('de') ? 'de' : 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const setLang = useCallback((l: Lang) => {
    localStorage.setItem('astro-proto:lang', l)
    setLangState(l)
  }, [])
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  const t = useCallback((k: DictKey, v?: Record<string, string | number>) => translate(lang, k, v), [lang])
  return <I18nCtx.Provider value={{ lang, setLang, t }}>{children}</I18nCtx.Provider>
}

export function useI18n() {
  const c = useContext(I18nCtx)
  if (!c) throw new Error('useI18n outside provider')
  return c
}

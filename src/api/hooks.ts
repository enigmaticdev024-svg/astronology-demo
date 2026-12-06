import { useEffect, useRef, useState } from 'react'
import { STORE_EVENT } from './storage'

/** Re-reads `read()` whenever the mock store changes (same tab or other tabs). */
export function useStore<T>(read: () => T): T {
  const ref = useRef(read)
  ref.current = read
  const [value, setValue] = useState(read)
  useEffect(() => {
    const h = () => setValue(ref.current())
    window.addEventListener(STORE_EVENT, h)
    window.addEventListener('storage', h)
    return () => {
      window.removeEventListener(STORE_EVENT, h)
      window.removeEventListener('storage', h)
    }
  }, [])
  return value
}

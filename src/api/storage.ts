/**
 * Tiny localStorage persistence used by the mock API.
 * Every write fires a "store" event so React hooks can re-read (see useStore in api/hooks.ts).
 * In production these modules become fetch() calls to the backend.
 */
const PREFIX = 'astro-proto:'
export const STORE_EVENT = 'astro-store'

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function save<T>(key: string, value: T) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value))
  window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: key }))
}

export function clearAll() {
  Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).forEach(k => localStorage.removeItem(k))
  window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: '*' }))
}

/** Simulated network latency. */
export const delay = (ms = 350) => new Promise(r => setTimeout(r, ms))

export const uid = (prefix = '') => prefix + Math.random().toString(36).slice(2, 10)

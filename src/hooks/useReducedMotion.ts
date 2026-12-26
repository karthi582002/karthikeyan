import { useSyncExternalStore } from 'react'

const query = '(prefers-reduced-motion: reduce)'
export const prefersReducedMotion = () => window.matchMedia(query).matches

export function useReducedMotion() {
  return useSyncExternalStore((notify) => {
    const m = window.matchMedia(query)
    m.addEventListener('change', notify)
    return () => m.removeEventListener('change', notify)
  }, prefersReducedMotion)
}

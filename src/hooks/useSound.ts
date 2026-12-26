import { useSyncExternalStore } from 'react'

/** One sound switch for the rocket and the car, remembered between visits. */
let on = (() => { try { return localStorage.getItem('nexus-sound') !== 'off' } catch { return true } })()
const listeners = new Set<() => void>()
export const soundOn = () => on
export function setSound(next: boolean) {
  on = next
  try { localStorage.setItem('nexus-sound', next ? 'on' : 'off') } catch { /* lasts for this visit */ }
  listeners.forEach((l) => l())
}
export const useSound = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, soundOn)

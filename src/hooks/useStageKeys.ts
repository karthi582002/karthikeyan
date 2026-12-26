import { useEffect, useRef, useState, type RefObject } from 'react'

export type StageKey = 'left' | 'right' | 'enter' | 'sound'
const NAMES: Record<string, StageKey> = { ArrowLeft: 'left', ArrowRight: 'right', Enter: 'enter', m: 'sound', M: 'sound' }

/**
 * Keyboard control for a 3D section, only while that section fills the screen.
 * The arrow keys for scrolling, Space and Tab are never touched, so nobody gets
 * held here. Returns the keys that are down, for the on-screen keycaps.
 */
export function useStageKeys(area: RefObject<HTMLElement | null>, on: boolean, act: (key: StageKey, down: boolean) => void) {
  const [down, setDown] = useState<StageKey | null>(null)
  const run = useRef(act)
  useEffect(() => { run.current = act })
  useEffect(() => {
    if (!on) return
    let current: StageKey | null = null
    const release = () => {
      if (!current) return
      run.current(current, false)
      current = null
      setDown(null)
    }
    const press = (e: KeyboardEvent) => {
      const key = NAMES[e.key]
      if (!key || e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement
      if (t.closest?.('input, textarea, select, [contenteditable], #menu')) return
      // Enter on a focused link or button belongs to that link or button.
      if (key === 'enter' && t.closest?.('a, button')) return
      const r = area.current?.getBoundingClientRect()
      const h = window.innerHeight
      if (!r || Math.min(r.bottom, h) - Math.max(r.top, 0) < h * 0.6) return
      e.preventDefault()
      if (e.repeat) return
      release()
      current = key
      setDown(key)
      run.current(key, true)
    }
    const lift = (e: KeyboardEvent) => { if (NAMES[e.key] === current) release() }
    window.addEventListener('keydown', press)
    window.addEventListener('keyup', lift)
    window.addEventListener('blur', release)
    return () => {
      release()
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', lift)
      window.removeEventListener('blur', release)
    }
  }, [on, area])
  return down
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from './useReducedMotion'

/**
 * Walks through `count` choices as an element crosses the screen. The first tap
 * or click takes over, and scrolling stops deciding.
 */
export function useScrollStep<T extends HTMLElement>(count: number, first = 0) {
  const ref = useRef<T>(null)
  const [step, setStep] = useState(first)
  const [auto, setAuto] = useState(() => !prefersReducedMotion())
  useEffect(() => {
    if (!auto) return
    const read = () => {
      const r = ref.current?.getBoundingClientRect()
      if (!r || r.bottom < 0 || r.top > window.innerHeight) return
      // From the element's middle at 85% of the screen to its middle at 25%.
      const middle = (r.top + r.height / 2) / window.innerHeight
      const p = Math.max(0, Math.min(0.999, (0.85 - middle) / 0.6))
      setStep(Math.floor(p * count))
    }
    read()
    window.addEventListener('scroll', read, { passive: true })
    return () => window.removeEventListener('scroll', read)
  }, [auto, count])
  const pick = useCallback((i: number) => { setAuto(false); setStep(i) }, [])
  return { ref, step, pick, auto }
}

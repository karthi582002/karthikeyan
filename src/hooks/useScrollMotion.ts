import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useReducedMotion } from './useReducedMotion'

gsap.registerPlugin(ScrollTrigger)

/**
 * Scroll-linked movement for ordinary page content. Elements opt in with data-move:
 * "left" or "right" slide in from that side, "rise" comes up, "grow" scales up,
 * and "deal" brings its children in one after another.
 */
export function useScrollMotion() {
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    const small = window.innerWidth < 900
    const from: Record<string, gsap.TweenVars> = {
      left: { x: small ? -46 : -90, opacity: 0 },
      right: { x: small ? 46 : 90, opacity: 0 },
      rise: { y: 70, opacity: 0 },
      grow: { scale: 0.86, opacity: 0.2 },
    }
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-move]').forEach((el) => {
        const kind = el.dataset.move!
        const deal = kind === 'deal'
        gsap.from(deal ? el.children : el, {
          ...(deal ? { x: (i: number) => (i % 2 ? 40 : -40), y: 26, opacity: 0, stagger: 0.12 } : from[kind]),
          ease: 'power1.out',
          scrollTrigger: { trigger: el, start: 'top 98%', end: deal ? 'top 52%' : 'top 66%', scrub: 0.5 },
        })
      })
    })
    // Images and fonts settle the layout after first paint.
    const id = setTimeout(() => ScrollTrigger.refresh(), 600)
    return () => { clearTimeout(id); ctx.revert() }
  }, [reduced])
}

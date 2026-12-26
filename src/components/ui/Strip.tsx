import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { clusters } from '../../data/skills'
import { prefersReducedMotion } from '../../hooks/useReducedMotion'

gsap.registerPlugin(ScrollTrigger)
const used = clusters.flatMap((c) => c.skills).filter((s) => s.level === 'work').map((s) => s.name)
const rows = [used.slice(0, 7), used.slice(7)]

/** Two lines of tools used at work, drawn past each other by the scroll. Everything here is listed again below. */
export function Strip() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.strip-row').forEach((row, i) => {
        const range = i ? [-34, 0] : [0, -34]
        gsap.fromTo(row, { xPercent: range[0] }, { xPercent: range[1], ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: 0.4 } })
      })
    }, ref)
    return () => ctx.revert()
  }, [])
  return (
    <div className="strip" ref={ref} aria-hidden="true">
      {rows.map((r, i) => <div key={i} className="strip-row">{[...r, ...r].map((t, k) => <span key={k}>{t}</span>)}</div>)}
    </div>
  )
}

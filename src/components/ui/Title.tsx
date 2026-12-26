import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from '../../hooks/useReducedMotion'

gsap.registerPlugin(ScrollTrigger)

/** Section heading. Each line rises into place once, the first time it is seen. */
export function Title({ lines, className = '', as: Tag = 'h2' }: { lines: string[]; className?: string; as?: 'h2' | 'h3' | 'p' }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from('.line > span', { yPercent: 104, duration: 1.1, stagger: 0.09, ease: 'power3.out', scrollTrigger: { trigger: ref.current, start: 'top 88%', once: true } })
    }, ref)
    return () => ctx.revert()
  }, [])
  return (
    <Tag ref={ref} className={`title ${className}`}>
      {lines.map((l, i) => <span className="line" key={l}><span>{l}{i < lines.length - 1 ? ' ' : ''}</span></span>)}
    </Tag>
  )
}

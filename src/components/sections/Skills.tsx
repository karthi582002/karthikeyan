import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { liftAt, lockedAt, parts, READY, rocket, scrollForPart } from '../../data/launch'
import { clusters, levels, type Level, type Skill } from '../../data/skills'
import { driveRocket, stopEngine, wakeEngine } from '../../hooks/engine'
import { scrollInTrack, trackProgress } from '../../hooks/track'
import { useMedia, useStacked, useTouch } from '../../hooks/usePortrait'
import { setSound, soundOn } from '../../hooks/useSound'
import { useStageKeys } from '../../hooks/useStageKeys'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { Controls } from '../ui/Controls'
import { Stage } from '../ui/Stage'
import { use3D } from '../../hooks/use3D'
import { Title } from '../ui/Title'

const all = clusters.flatMap((c) => c.skills)
const partOf = (skill: string) => parts.findIndex((p) => p.skills.some((s) => s.name === skill))
type Phase = 'build' | 'ready' | 'lift' | 'gone'
const phaseAt = (p: number): Phase => (liftAt(p) > 0.86 ? 'gone' : liftAt(p) > 0.02 ? 'lift' : p > READY - 0.02 ? 'ready' : 'build')

/**
 * Seven areas of work as the seven parts of a rocket. Scrolling locks them
 * together from the engine up and then launches it; the button does the same.
 */
export function Skills() {
  const track = useRef<HTMLDivElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const lines = useRef<(SVGPathElement | null)[]>([])
  const dots = useRef<(SVGCircleElement | null)[]>([])
  const names = useRef<(HTMLElement | null)[]>([])
  const reduced = useReducedMotion()
  const tall = useStacked()
  const touch = useTouch()
  const short = useMedia('(max-height: 579px) and (orientation: landscape)')
  const supported = use3D()
  const pinned = supported && !reduced && !short
  const canLaunch = supported && !reduced
  rocket.stacked = tall
  const [step, setStep] = useState(0)
  const [phase, setPhase] = useState<Phase>('build')
  const [picked, setPicked] = useState<Skill | null>(null)
  const [level, setLevel] = useState<Level | null>(null)
  const related = useMemo(() => new Set(picked ? [...picked.with, ...all.filter((s) => s.with.includes(picked.name)).map((s) => s.name)] : []), [picked])

  useEffect(() => { rocket.hot = new Set(picked ? [partOf(picked.name), ...[...related].map(partOf)] : []) }, [picked, related])

  useEffect(() => {
    rocket.pinned = pinned
    const el = pin.current!
    let box: { x: number; y: number }[] = []
    let top = 0
    const measure = () => {
      const base = el.getBoundingClientRect()
      top = el.querySelector('.launch-stage')!.getBoundingClientRect().top - base.top
      box = names.current.map((n, i) => {
        const r = n!.getBoundingClientRect()
        return { x: (parts[i].side > 0 ? r.left - 14 : r.right + 14) - base.left, y: r.top + r.height / 2 - base.top }
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    void document.fonts.ready.then(measure)
    const last = parts.map(() => '')
    let seen = 0
    // Until the 3D is running, the scroll alone moves things along, so nothing waits for it.
    const read = () => {
      if (!pinned || performance.now() - seen < 400) return
      const p = trackProgress(track.current!)
      setStep(Math.round(lockedAt(p)))
      setPhase(phaseAt(p))
    }
    read()
    window.addEventListener('scroll', read, { passive: true })
    rocket.onFrame = () => {
      seen = performance.now()
      const p = rocket.shown
      const lift = liftAt(p)
      el.style.setProperty('--lift', lift.toFixed(3))
      setStep(Math.round(lockedAt(p)))
      setPhase(phaseAt(p))
      driveRocket(p, soundOn())
      if (tall || !box.length) return
      parts.forEach((_, i) => {
        const a = rocket.anchors[i]
        const n = box[i]
        const x = Math.round(a.x * 2) / 2
        const y = Math.round((a.y + top) * 2) / 2
        const d = `M${n.x} ${n.y}H${n.x + (x - n.x) * 0.45}L${x} ${y}`
        if (d === last[i]) return
        last[i] = d
        lines.current[i]?.setAttribute('d', d)
        dots.current[i]?.setAttribute('cx', `${x}`)
        dots.current[i]?.setAttribute('cy', `${y}`)
      })
    }
    return () => { ro.disconnect(); window.removeEventListener('scroll', read); rocket.onFrame = null; rocket.pinned = false; stopEngine() }
  }, [pinned, tall])

  // Touching the page during a button launch hands control back to the visitor.
  useEffect(() => {
    const stop = () => { rocket.played = 0 }
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchmove', stop, { passive: true })
    const quiet = new IntersectionObserver((all) => { if (!all[all.length - 1].isIntersecting) stopEngine() })
    quiet.observe(track.current!)
    return () => { quiet.disconnect(); window.removeEventListener('wheel', stop); window.removeEventListener('touchmove', stop) }
  }, [])

  const go = (i: number) => {
    if (!pinned) return
    scrollInTrack(track.current!, scrollForPart(i))
  }
  const launch = () => {
    if (soundOn()) wakeEngine()
    rocket.played = performance.now()
  }
  const mute = () => {
    setSound(!soundOn())
    if (soundOn()) wakeEngine()
    else stopEngine()
  }
  const down = useStageKeys(pin, canLaunch, (key, pressed) => {
    if (key === 'left' || key === 'right') rocket.hold = pressed ? (key === 'left' ? -1 : 1) : 0
    else if (pressed && key === 'enter') launch()
    else if (pressed) mute()
  })
  // Drag sideways to spin the rocket.
  const grab = useRef<number | null>(null)
  const drag = {
    onPointerDown: (e: PointerEvent) => { grab.current = e.clientX },
    onPointerMove: (e: PointerEvent) => {
      if (grab.current === null) return
      rocket.push = Math.max(-9, Math.min(9, rocket.push + (e.clientX - grab.current) * 0.045))
      grab.current = e.clientX
    },
    onPointerUp: () => { grab.current = null },
    onPointerLeave: () => { grab.current = null },
    onPointerCancel: () => { grab.current = null },
  }

  const state = (s: Skill) => (level ? (s.level === level ? 'on' : 'off') : !picked ? 'idle' : s === picked ? 'picked' : related.has(s.name) ? 'near' : 'off')
  const status = phase === 'build' ? (step === 0 ? 'Scroll to build it' : `${step + 1} of 7 parts in place`) : phase === 'ready' ? 'Ready for launch' : 'Lift-off'

  const crew = (i: number) => {
    const p = parts[i]
    return (
      <div key={p.name} className="crew" data-on={pinned && i === step && phase === 'build'} data-side={p.side}>
        <h3><span ref={(n) => { names.current[i] = n }}>{p.name}</span></h3>
        <ul>
          {p.skills.map((s) => (
            <li key={s.name}>
              <button
                data-skill={s.name} data-level={s.level} data-state={state(s)} aria-pressed={s === picked}
                onClick={() => { setLevel(null); setPicked(s) }}
                onPointerEnter={(e) => e.pointerType === 'mouse' && !level && setPicked(s)}
              ><i data-level={s.level} />{s.name}</button>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <section id="skills" className="skills">
      <div className="wrap skills-head">
        <Title lines={['The tools behind', 'the engineering.']} />
        <div className="skills-levels" role="group" aria-label="Filter by experience">
          {(Object.keys(levels) as Level[]).map((l) => (
            <button key={l} aria-pressed={level === l} onClick={() => { setPicked(null); setLevel(level === l ? null : l) }}><i data-level={l} />{levels[l].label}</button>
          ))}
        </div>
      </div>
      <div ref={track} className={`launch ${pinned ? 'is-pinned' : ''}`}>
        <div ref={pin} className="launch-pin" data-pin data-phase={phase} onPointerLeave={(e) => e.pointerType === 'mouse' && setPicked(null)}>
          <div className="launch-stage-wrap" {...drag}>
            <Stage name="rocket" className="launch-stage is-clickable" scrub={pinned ? track : undefined} onSelect={go} label="A rocket in seven parts, one for each area of skills. The parts lock together from the engine up, and the rocket lifts off." />
          </div>
          <svg className="launch-lines" aria-hidden="true">
            {parts.map((p, i) => <g key={p.name} data-on={(pinned && i === step && phase === 'build') || (!!picked && (partOf(picked.name) === i || [...related].some((r) => partOf(r) === i)))}><path ref={(n) => { lines.current[i] = n }} /><circle ref={(n) => { dots.current[i] = n }} r="4.5" /></g>)}
          </svg>
          <div className="launch-crews">
            <div className="crews crews-left">{[5, 3, 1].map(crew)}</div>
            <div className="crews crews-right">{[6, 4, 2, 0].map(crew)}</div>
          </div>
          <p className="launch-words" aria-hidden="true">Seven areas.<br />One working system.</p>
          <div className="launch-bar">
            <div className="launch-rail" role="group" aria-label="Parts of the rocket">
              {parts.map((p, i) => <button key={p.name} aria-label={p.name} aria-pressed={i === step} data-done={i <= step} onClick={() => go(i)} />)}
            </div>
            <div className="skills-detail" aria-live="polite">
              {picked
                ? <><strong>{picked.name}</strong><p>{picked.role} <span>{levels[picked.level].note}</span></p></>
                : <><strong>{pinned ? status : 'Seven areas of work'}</strong><p>{pinned && phase !== 'build' ? (phase === 'gone' ? 'Launch it again, or keep scrolling.' : phase === 'lift' ? 'Keep scrolling to climb.' : 'Press Launch, or keep scrolling.') : `${touch ? 'Tap' : 'Point at'} a skill to see how it was used.`}</p></>}
            </div>
            {canLaunch && <Controls down={down} turn="Spin" action={phase === 'gone' ? 'Launch again' : 'Launch'} onAction={launch} onTurn={(w) => { rocket.hold = w }} onSound={mute} skipTo={pinned && phase !== 'gone' ? '#experience' : undefined} skipLabel="Skip the rocket" />}
          </div>
        </div>
      </div>
    </section>
  )
}

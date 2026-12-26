import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { BUILT, beatAt, paceAt, race, type Beat } from '../../data/race'
import { links, profile } from '../../data/profile'
import { driveEngine, stopEngine, wakeEngine } from '../../hooks/engine'
import { trackProgress } from '../../hooks/track'
import { useMedia, useTouch } from '../../hooks/usePortrait'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { setSound, soundOn } from '../../hooks/useSound'
import { useStageKeys } from '../../hooks/useStageKeys'
import { Button, ResumeButton } from '../ui/Button'
import { Controls } from '../ui/Controls'
import { Glyph } from '../ui/Glyph'
import { Stage } from '../ui/Stage'
import { use3D } from '../../hooks/use3D'

/**
 * The closing section. A race car is finished on the start line, runs down the
 * track on nitro, comes in and brakes, and then the words and contact details
 * appear above it. Links to #contact land on that last moment.
 */
export function Contact() {
  const track = useRef<HTMLDivElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const touch = useTouch()
  const short = useMedia('(max-height: 539px) and (orientation: landscape)')
  const supported = use3D()
  const pinned = supported && !reduced && !short
  const [beat, setBeat] = useState<Beat>(pinned ? 'build' : 'words')

  // The words must appear even if the 3D never loads, so the scroll decides whenever the scene is not running.
  useEffect(() => {
    race.pinned = pinned
    if (!pinned) { setBeat('words'); return }
    let seen = 0
    const read = () => {
      if (performance.now() - seen < 400) return
      setBeat(beatAt(trackProgress(track.current!)))
    }
    race.onFrame = () => {
      seen = performance.now()
      setBeat(beatAt(race.shown))
      driveEngine(race.shown, race.rev, soundOn())
    }
    read()
    window.addEventListener('scroll', read, { passive: true })
    return () => { window.removeEventListener('scroll', read); race.onFrame = null; race.pinned = false; stopEngine() }
  }, [pinned])

  // Browsers allow sound after a click, tap or key press anywhere, so the engine is made ready then.
  useEffect(() => {
    if (!supported || reduced) return
    const wake = () => { if (soundOn()) wakeEngine() }
    const stop = () => { race.played = 0 }
    const quiet = new IntersectionObserver((all) => { if (!all[all.length - 1].isIntersecting) stopEngine() })
    quiet.observe(track.current!)
    const hide = () => { if (document.hidden) stopEngine() }
    window.addEventListener('click', wake)
    window.addEventListener('keydown', wake)
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchmove', stop, { passive: true })
    document.addEventListener('visibilitychange', hide)
    return () => {
      quiet.disconnect()
      window.removeEventListener('click', wake)
      window.removeEventListener('keydown', wake)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchmove', stop)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [supported, reduced])

  const flip = () => {
    setSound(!soundOn())
    if (soundOn()) { wakeEngine(); race.rev = Math.max(race.rev, 0.7) } else stopEngine()
  }
  const start = () => { if (soundOn()) wakeEngine(); race.played = performance.now() }

  const live = supported && !reduced
  const down = useStageKeys(pin, live, (key, pressed) => {
    if (key === 'left' || key === 'right') race.steer = pressed ? (key === 'left' ? 1 : -1) : 0
    else if (pressed && key === 'enter') start()
    else if (pressed) flip()
  })

  // Drag to steer or turn the car; a tap revs it.
  const from = useRef<{ x: number; moved: number } | null>(null)
  const release = () => { from.current = null; race.dragging = false; race.steer = 0 }
  const hand = {
    onPointerDown: (e: PointerEvent) => { from.current = { x: e.clientX, moved: 0 }; race.dragging = true },
    onPointerMove: (e: PointerEvent) => {
      if (!from.current) return
      const dx = e.clientX - from.current.x
      from.current = { x: e.clientX, moved: from.current.moved + Math.abs(dx) }
      if (paceAt(race.shown) > 0.05) race.steer = Math.max(-1, Math.min(1, race.steer - dx * 0.016))
      else race.turn = Math.max(-1.5, Math.min(1.5, race.turn + dx * 0.007))
    },
    onPointerUp: () => {
      if (from.current && from.current.moved < 7 && race.shown > BUILT) race.rev = 1
      release()
    },
    onPointerLeave: release,
    onPointerCancel: release,
  }

  const hint = { build: 'Scroll to build the car', grid: 'Ready to race', race: touch ? 'Nitro! Swipe to steer' : 'Nitro!', words: `${touch ? 'Tap' : 'Click'} the car to rev it` }[beat]
  return (
    <section className="contact" aria-label="Contact">
      <div ref={track} className={`race ${pinned ? 'is-pinned' : ''}`}>
        <div id="contact" className="race-finish" />
        <div ref={pin} className="race-pin" data-pin data-beat={beat}>
          <div className="race-stage-wrap" {...(live ? hand : {})}>
            <Stage name="car" className="race-stage" scrub={pinned ? track : undefined} label="A blue race car. Its wheels, wings and engine cover are fitted at the start line, it races down the track on nitro, and it brakes to a stop." />
          </div>
          <div className="wrap race-words">
            <h2 className="title">{['Let’s build something', 'meaningful.'].map((l) => <span className="line" key={l}><span>{l} </span></span>)}</h2>
            <div className="contact-ways">
              <a className="contact-mail" href={`mailto:${profile.email}`}>{profile.email}</a>
              <a className="contact-phone" href={profile.phoneHref}>{profile.phone}</a>
              <div className="actions">
                <Button href={`mailto:${profile.email}`}>Email me</Button>
                <ResumeButton />
              </div>
            </div>
          </div>
          {live && (
            <div className="race-bar">
              <p>{hint}</p>
              <Controls down={down} turn={beat === 'race' ? 'Steer' : 'Turn'} action={beat === 'words' ? 'Race again' : 'Race'} onAction={start} onTurn={(w) => { race.steer = -w }} onSound={flip} skipTo={pinned && beat !== 'words' ? '#contact' : undefined} skipLabel="Skip to the contact details" />
            </div>
          )}
        </div>
      </div>
      <footer className="wrap foot">
        <p className="foot-brand"><Glyph className="w-9" />{profile.brand}</p>
        <p>{profile.name}, {profile.locationFull}</p>
        <ul>{links.map((l) => <li key={l.label}><a className="link" href={l.href} target="_blank" rel="noreferrer">{l.label}</a></li>)}</ul>
      </footer>
    </section>
  )
}

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { profile } from '../../data/profile'
import { process, scrollFor, storyAt } from '../../data/process'
import { usePortrait, useShort } from '../../hooks/usePortrait'
import { scrollInTrack, trackProgress } from '../../hooks/track'
import { prefersReducedMotion, useReducedMotion } from '../../hooks/useReducedMotion'
import { Button, ResumeButton } from '../ui/Button'
import { Stage } from '../ui/Stage'
import { use3D } from '../../hooks/use3D'
import { Title } from '../ui/Title'

const LABEL = 'Colored records leave seven branches, pass through a ring, settle into an even grid, group into a model, and assemble into a dashboard.'

/** Fills the timeline and tells the Christmas snowman where to walk. */
function place(fill: HTMLElement, at: number) {
  fill.style.transform = `scaleX(${at})`
  fill.parentElement!.dataset.at = at.toFixed(4)
}

/**
 * The opening. It stays in place while scrolling carries the records from seven
 * branches to a dashboard. The name and buttons remain in view throughout.
 */
export function Hero() {
  const root = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLElement>(null)
  const bar = useRef<HTMLSpanElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const supported = use3D()
  const tall = usePortrait()
  const short = useShort()
  const scrub = supported && !reduced && !short
  const [step, setStep] = useState(scrub ? 0 : 4)
  const [moved, setMoved] = useState(false)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.hero h1 span', { yPercent: 104, duration: 1.1 }, 0.05)
        .from('.hero-headline .line > span', { yPercent: 104, duration: 1, stagger: 0.09 }, 0.25)
        .from('.hero-soft', { opacity: 0, duration: 1, stagger: 0.07, ease: 'power1.out' }, 0.35)
    }, root)
    return () => ctx.revert()
  }, [])

  useEffect(() => {
    if (!scrub) {
      if (bar.current) place(bar.current, step / 4)
      return
    }
    const read = () => {
      const p = trackProgress(track.current!)
      const story = storyAt(p, tall) * 4
      pin.current!.style.setProperty('--p', p.toFixed(4))
      pin.current!.toggleAttribute('data-away', p > 0.072)
      place(bar.current!, story / 4)
      setMoved(p > 0.02)
      setStep(Math.min(4, Math.floor(story + 0.45)))
    }
    read()
    window.addEventListener('scroll', read, { passive: true })
    window.addEventListener('resize', read)
    return () => {
      window.removeEventListener('scroll', read)
      window.removeEventListener('resize', read)
    }
  }, [scrub, step, tall])

  const jump = (i: number) => {
    if (!scrub) return setStep(i)
    scrollInTrack(track.current!, scrollFor(i / 4, tall))
  }

  return (
    <div id="home" ref={root}>
      <section ref={track} className={`hero ${scrub ? 'is-scrubbed' : ''} ${tall ? 'is-tall' : ''}`}>
        <div className="hero-pin" ref={pin} data-pin>
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <p className="hero-eyebrow hero-soft">Engineering / Data / Architecture</p>
              <h1><span>{profile.name}</span></h1>
              <p className="hero-role hero-soft">{profile.role}</p>
              <p className="hero-headline">{profile.headline.map((l) => <span className="line" key={l}><span>{l} </span></span>)}</p>
              <p className="hero-intro hero-soft">{profile.intro}</p>
              <div className="actions hero-soft">
                <Button href="#projects">Explore my work</Button>
                <ResumeButton />
              </div>
              <p className="hero-place hero-soft">{profile.location}</p>
            </div>
            <div className="hero-story">
              <Stage key={tall ? 'tall' : 'wide'} name={tall ? 'tower' : 'story'} className="hero-stage" label={LABEL} scrub={scrub ? track : undefined} active={scrub ? undefined : step} />
              {tall && scrub && <p className="story-cue" aria-hidden="true">Scroll to follow the data</p>}
              <div className="story-panel hero-soft">
                <div className="story-caption" key={step}>
                  <h2>{process[step].title}</h2>
                  <p>{process[step].body}</p>
                </div>
                <div className="story-rail" data-ledge="snowman" aria-hidden="true"><span ref={bar} /></div>
                <div className="story-steps" role="group" aria-label="From seven branches to one dashboard">
                  {process.map((s, i) => <button key={s.name} aria-pressed={i === step} data-done={i < step} onClick={() => jump(i)}>{s.name}</button>)}
                </div>
                <p className="note">{scrub && !moved ? 'Scroll to follow the data.' : 'Illustrative shapes, not real business figures.'}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="tagline wrap">
        <div>
          <p className="hero-intro-small">{profile.intro}</p>
          <Title as="p" lines={['From Data Architecture', 'to Intelligent Systems.']} />
          <p>{profile.statement}</p>
        </div>
        <Stage name="core" label="Six plates of glass and porcelain that draw together into one block as you scroll." />
      </section>
    </div>
  )
}

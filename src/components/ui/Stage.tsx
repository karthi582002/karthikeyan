import { Component, lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { use3D, whenQuiet } from '../../hooks/use3D'
import { trackProgress } from '../../hooks/track'
import { useTheme } from '../../hooks/useTheme'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { stages, type SceneName } from '../../stage/types'
import { still } from '../../stage/stills'

const StageCanvas = lazy(() => import('../../stage/StageCanvas'))

class Boundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  componentDidCatch() { this.props.onError() }
  render() { return this.state.failed ? null : this.props.children }
}

interface Props {
  name: SceneName
  label: string
  className?: string
  active?: number
  onSelect?: (i: number) => void
  /** A tall section to scrub through: progress runs 0 to 1 over its length. */
  scrub?: RefObject<HTMLElement | null>
}

/**
 * A 3D set that scrolls with the page. A still of the scene shows first; the
 * live version mounts as it nears the screen, pauses when out of view, and is
 * released when far away. Without WebGL the still simply stays.
 */
export function Stage({ name, label, className = '', active, onSelect, scrub }: Props) {
  const { dark, festive } = useTheme()
  const ref = useRef<HTMLDivElement>(null)
  const progress = useRef(0)
  const reduced = useReducedMotion()
  const live = use3D()
  const [near, setNear] = useState(false)
  const [visible, setVisible] = useState(false)
  const [awake, setAwake] = useState(!document.hidden)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const tries = useRef(0)
  // Releasing a scene also ends its WebGL context, which is not a fault. For a
  // real one, show the still for a moment and start again, a few times at most.
  const recover = (e?: Event) => {
    if (e?.target && !(e.target as Node).isConnected) return
    setReady(false)
    setFailed(true)
    if (tries.current++ < 4) setTimeout(() => setFailed(false), 1200)
  }
  const light = window.innerWidth < 900 || window.matchMedia('(pointer: coarse)').matches

  useEffect(() => {
    const el = ref.current
    if (!el || !live) return
    let cancel = () => {}
    const mount = new IntersectionObserver((all) => { if (all[all.length - 1].isIntersecting) { cancel(); cancel = whenQuiet(() => setNear(true)) } }, { rootMargin: '110% 0px' })
    const release = new IntersectionObserver((all) => {
      if (!all[all.length - 1].isIntersecting) { cancel(); setNear(false); setReady(false); setFailed(false); tries.current = 0 }
    }, { rootMargin: light ? '160% 0px' : '400% 0px' })
    const show = new IntersectionObserver((all) => setVisible(all[all.length - 1].isIntersecting), { rootMargin: '4% 0px' })
    // Let the first screen paint before any 3D code is fetched.
    const id = setTimeout(() => { mount.observe(el); release.observe(el); show.observe(el) }, 250)
    const onVisibility = () => setAwake(!document.hidden)
    const onScroll = () => {
      if (scrub?.current) {
        progress.current = trackProgress(scrub.current)
        return
      }
      const r = el.getBoundingClientRect()
      progress.current = Math.max(-1, Math.min(1, -(r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight))
    }
    onScroll()
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      clearTimeout(id)
      cancel()
      mount.disconnect(); release.disconnect(); show.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('scroll', onScroll)
    }
  }, [light, scrub, live])

  return (
    <div ref={ref} className={`stage ${className}`} style={{ '--ratio': stages[name].ratio } as CSSProperties} role="img" aria-label={label}>
      <img src={still(name === 'story' && scrub ? 'start' : name === 'tower' && scrub ? 'tower-start' : name, dark)} alt="" loading={name === 'story' || name === 'tower' ? 'eager' : 'lazy'} fetchPriority={name === 'story' || name === 'tower' ? 'high' : 'auto'} className={live && ready && near && !failed ? 'is-hidden' : ''} />
      {live && near && !failed && (
        <Boundary onError={() => recover()}>
          <Suspense fallback={null}>
            <div className={`stage-live ${ready ? 'is-ready' : ''}`}>
              <StageCanvas
                look={{ dark, festive }} name={name} progress={progress} active={active} onSelect={onSelect} running={visible && awake} still={reduced} light={light}
                onReady={() => setReady(true)} onLost={recover}
              />
            </div>
          </Suspense>
        </Boundary>
      )}
    </div>
  )
}

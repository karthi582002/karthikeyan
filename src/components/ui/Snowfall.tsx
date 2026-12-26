import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'

const BIN = 4
const LEDGES = '[data-ledge], .btn-solid, .btn-line'
interface Drift { el: HTMLElement; h: Float32Array; cap: number; round: number; man: boolean; /** Its element is hidden right now */ gone: boolean }
interface Flake { x: number; y: number; r: number; v: number; s: number }
interface Ball { x: number; y: number; vx: number; vy: number; r: number }

/**
 * Snow falls over the page and settles on buttons and rules. Drifts can be
 * brushed with the cursor, or grabbed and thrown. The canvas never takes
 * clicks, so everything under it keeps working.
 */
export function Snowfall({ dark }: { dark: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const night = useRef(dark)
  const redraw = useRef(() => {})
  useEffect(() => { night.current = dark; redraw.current() }, [dark])

  useEffect(() => {
    const canvas = ref.current!
    const g = canvas.getContext('2d')!
    let elapsed = 0
    let W = 0, H = 0, raf = 0, last = 0, tick = 0
    let flakes: Flake[] = []
    const balls: Ball[] = []
    const drifts = new Map<HTMLElement, Drift>()
    const mouse = { x: -99, y: -99, vx: 0, vy: 0, held: null as Ball | null }
    const small = window.innerWidth < 900

    const spawn = (y = -10): Flake => {
      const near = Math.random()
      return { x: Math.random() * W, y, r: 1 + near * near * 2.6, v: 24 + near * 46, s: Math.random() * 6.3 }
    }
    const resize = () => {
      const d = Math.min(devicePixelRatio, 1.5)
      // The visible size of the layer. innerWidth would include the scrollbar and shift every drift.
      W = canvas.clientWidth
      H = canvas.clientHeight
      canvas.width = Math.round(W * d)
      canvas.height = Math.round(H * d)
      g.setTransform(d, 0, 0, d, 0, 0)
      flakes = reduced ? [] : Array.from({ length: Math.round((small ? 46 : 110) * Math.min(1.3, W / 1300 + 0.3)) }, () => spawn(Math.random() * H))
      drifts.clear()
      find()
    }
    const find = () => {
      document.querySelectorAll<HTMLElement>(LEDGES).forEach((el) => {
        if (!el.offsetWidth || drifts.get(el)?.h.length === Math.ceil(el.offsetWidth / BIN) + 1) return
        const pill = el.classList.contains('btn')
        const n = Math.ceil(el.offsetWidth / BIN) + 1
        const cap = pill ? 9 : 15
        const h = new Float32Array(n)
        // Some snow has already fallen before anyone arrives.
        for (let i = 0; i < n; i++) h[i] = cap * (0.42 + 0.2 * Math.sin(i * 0.21) + 0.13 * Math.sin(i * 0.53 + 2))
        drifts.set(el, { el, h, cap, round: pill ? el.offsetHeight / 2 : 0, man: el.dataset.ledge === 'snowman', gone: false })
      })
    }
    /** The ledge surface at i. Pill ends curve away, so snow follows the curve. */
    const base = (d: Drift, i: number) => {
      const x = Math.max(0, Math.min(i * BIN, d.el.offsetWidth - i * BIN))
      return d.round && x < d.round ? d.round - Math.sqrt(Math.max(0, d.round ** 2 - (d.round - x) ** 2)) : 0
    }
    const limit = (d: Drift, i: number) => {
      const b = base(d, i)
      return b > d.round * 0.5 ? 0 : d.cap * (1 - b / Math.max(1, d.round * 0.5))
    }
    const settle = (x: number, y: number, amount: number) => {
      for (const d of drifts.values()) {
        if (d.gone) continue
        const r = d.el.getBoundingClientRect()
        if (x < r.left || x > r.right || r.bottom < 80 || r.top > H) continue
        const i = Math.floor((x - r.left) / BIN)
        const top = r.top + base(d, i) - d.h[i]
        if (y < top || y > r.top + 12) continue
        for (let k = -3; k <= 3; k++) {
          const j = i + k
          if (j >= 0 && j < d.h.length) d.h[j] = Math.min(limit(d, j) * 1.15, d.h[j] + amount * (1 - Math.abs(k) / 4))
        }
        return true
      }
      return false
    }
    const at = (x: number, y: number, reach: number) => {
      for (const d of drifts.values()) {
        if (d.gone) continue
        const r = d.el.getBoundingClientRect()
        if (x < r.left || x > r.right || r.top < 80) continue
        const i = Math.floor((x - r.left) / BIN)
        const top = r.top + base(d, i)
        let near = 0
        for (let k = Math.max(0, i - 6); k <= Math.min(d.h.length - 1, i + 6); k++) near = Math.max(near, d.h[k])
        if (near > 2 && y > top - near - reach && y < top) return { d, i, top }
      }
      return null
    }
    const dig = (d: Drift, i: number, width: number, share: number) => {
      let sum = 0
      for (let k = -width; k <= width; k++) {
        const j = i + k
        if (j < 0 || j >= d.h.length) continue
        const take = d.h[j] * share * (1 - Math.abs(k) / (width + 1))
        d.h[j] -= take
        sum += take
      }
      return sum
    }

    // The snowman walks the timeline: he heads for the story's current position.
    const man = { at: -1, gait: 0, lean: 0 }
    const walk = (d: Drift, width: number, dt: number) => {
      const goal = Number(d.el.dataset.at ?? 0)
      if (man.at < 0 || reduced) man.at = goal
      const step = (goal - man.at) * (1 - Math.exp(-dt * 7))
      man.at += step
      const px = step * width
      man.gait += Math.abs(px) * 0.11
      const speed = dt > 0 ? px / dt : 0
      man.lean += (Math.max(-0.2, Math.min(0.2, speed * 0.0007)) - man.lean) * Math.min(1, dt * 9)
    }
    const snowman = (x0: number, y0: number) => {
      const stride = Math.min(1, Math.abs(man.lean) * 9)
      const x = 0
      const y = 0
      g.save()
      g.translate(x0, y0 - Math.abs(Math.sin(man.gait)) * 4 * stride)
      g.rotate(man.lean + Math.sin(man.gait) * 0.09 * stride)
      const edge = night.current ? '#9fb4d1' : '#a9c0dc'
      g.lineWidth = 1.2
      g.strokeStyle = edge
      g.fillStyle = night.current ? '#f3f8ff' : '#fbfdff'
      for (const [r, dy] of [[11, 9], [7.5, 25]]) { g.beginPath(); g.arc(x, y - dy, r, 0, 7); g.fill(); g.stroke() }
      g.fillStyle = '#c93a46'
      g.beginPath(); g.roundRect(x - 7, y - 20, 14, 4, 2); g.fill()
      g.fillRect(x + 2, y - 18, 4, 8)
      g.fillStyle = '#273142'
      g.beginPath(); g.arc(x - 2.4, y - 27, 1.1, 0, 7); g.arc(x + 2.8, y - 27, 1.1, 0, 7); g.fill()
      g.fillRect(x - 8, y - 32.5, 16, 2)
      g.fillRect(x - 5, y - 41, 10, 9)
      g.fillStyle = '#e8853d'
      g.beginPath(); g.moveTo(x, y - 25.5); g.lineTo(x + 7, y - 24); g.lineTo(x, y - 23); g.fill()
      g.restore()
    }
    const paint = () => {
      g.clearRect(0, 0, W, H)
      const dk = night.current
      for (const d of drifts.values()) {
        d.gone = getComputedStyle(d.el).visibility === 'hidden'
        if (d.gone) continue
        const r = d.el.getBoundingClientRect()
        // Nothing is drawn under the navigation bar.
        if (r.top < 96 || r.top > H + 20 || !r.width) continue
        const n = d.h.length
        // Draw only the part of the ledge flat enough to hold snow.
        let a = 0
        let z = n - 1
        while (a < z && limit(d, a) <= 0) a++
        while (z > a && limit(d, z) <= 0) z--
        const at = (i: number) => r.left + Math.min(i * BIN, r.width)
        g.beginPath()
        g.moveTo(at(a), r.top + base(d, a))
        for (let i = a; i <= z; i++) g.lineTo(at(i), r.top + base(d, i) - Math.max(0, d.h[i]))
        for (let i = z; i >= a; i--) g.lineTo(at(i), r.top + base(d, i) + (d.round && d.h[i] > 0.6 ? 1.5 : 0))
        g.closePath()
        g.fillStyle = dk ? '#eaf2fd' : '#f2f7fd'
        g.fill()
        g.strokeStyle = dk ? '#b8c9e0' : '#b3c8e2'
        g.lineWidth = 1.1
        g.stroke()
        if (d.man) {
          walk(d, r.width - 32, elapsed)
          const x = 16 + man.at * (r.width - 32)
          snowman(r.left + x, r.top - d.h[Math.min(n - 1, Math.floor(x / BIN))] * 0.6)
        }
      }
      g.fillStyle = dk ? '#ffffffd9' : '#a9c3e2cc'
      g.beginPath()
      for (const f of flakes) { g.moveTo(f.x + f.r, f.y); g.arc(f.x, f.y, f.r, 0, 7) }
      g.fill()
      g.fillStyle = dk ? '#f3f8ff' : '#fbfdff'
      g.strokeStyle = '#a9c0dc'
      g.lineWidth = 1.2
      for (const b of balls) { g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); if (b.r > 3) g.stroke() }
    }
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000 || 0)
      last = now
      elapsed = dt
      if (++tick % 90 === 0) find()
      const wind = Math.sin(now * 0.00012) * 14
      flakes.forEach((f, i) => {
        f.y += f.v * dt
        f.x += (Math.sin(now * 0.001 + f.s) * 12 + wind) * dt
        if (f.y > H + 8 || (f.y > 90 && settle(f.x, f.y, 0.3 + f.r * 0.16))) flakes[i] = spawn()
        if (f.x < -10) f.x = W + 8
        if (f.x > W + 10) f.x = -8
      })
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i]
        if (b === mouse.held) { b.x = mouse.x; b.y = mouse.y; continue }
        b.vy += 900 * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        const hit = b.vy > 0 && settle(b.x, b.y, b.r * 0.5)
        if (hit && b.r > 5) burst(b)
        if (hit || b.y > H + 30 || b.x < -40 || b.x > W + 40) balls.splice(i, 1)
      }
      // Loose snow slumps until its slope is gentle.
      for (const d of drifts.values()) {
        for (let i = 1; i < d.h.length; i++) {
          const gap = d.h[i] - d.h[i - 1]
          if (Math.abs(gap) > 1.1) { const m = gap * 0.12; d.h[i] -= m; d.h[i - 1] += m }
        }
        for (let i = 0; i < d.h.length; i++) d.h[i] = Math.min(d.h[i], limit(d, i) * 1.2)
      }
      mouse.vx *= 0.86
      mouse.vy *= 0.86
      paint()
    }
    const burst = (b: Ball) => {
      for (let k = 0; k < 12 && balls.length < 160; k++) balls.push({ x: b.x, y: b.y - 6, vx: (Math.random() - 0.5) * 260 + b.vx * 0.15, vy: -90 - Math.random() * 190, r: 1.2 + Math.random() * 1.8 })
    }

    let stamp = 0
    // The last moments of the cursor's path decide how hard a throw is.
    let brushing = false
    let path: { x: number; y: number; t: number }[] = []
    const move = (e: PointerEvent) => {
      const dt = Math.max(8, e.timeStamp - stamp) / 1000
      stamp = e.timeStamp
      mouse.vx = mouse.vx * 0.5 + ((e.clientX - mouse.x) / dt) * 0.5
      mouse.vy = mouse.vy * 0.5 + ((e.clientY - mouse.y) / dt) * 0.5
      mouse.x = e.clientX
      mouse.y = e.clientY
      path = [...path.filter((q) => e.timeStamp - q.t < 90), { x: e.clientX, y: e.clientY, t: e.timeStamp }]
      if (e.pointerType !== 'mouse') return
      const over = at(mouse.x, mouse.y, 8)
      document.documentElement.style.cursor = mouse.held ? 'grabbing' : over ? 'grab' : ''
      // A quick pass brushes snow off.
      const sweep = brushing
      brushing = !!over
      if (over && sweep && !mouse.held && Math.abs(mouse.vx) > 260) {
        const amount = dig(over.d, over.i, 3, 0.4)
        for (let k = 0; k < Math.min(5, amount) && balls.length < 160; k++) balls.push({ x: mouse.x, y: over.top - 6, vx: mouse.vx * (0.15 + Math.random() * 0.25), vy: -60 - Math.random() * 130, r: 1.2 + Math.random() * 1.6 })
      }
    }
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      const over = at(e.clientX, e.clientY, 8)
      if (!over) return
      const amount = dig(over.d, over.i, 6, 0.85)
      mouse.held = { x: e.clientX, y: e.clientY, vx: 0, vy: 0, r: Math.min(13, 6 + amount * 0.09) }
      balls.push(mouse.held)
      document.documentElement.style.cursor = 'grabbing'
      e.preventDefault()
    }
    const up = (e: PointerEvent) => {
      if (!mouse.held) return
      const from = path.find((q) => e.timeStamp - q.t < 140)
      const dt = from ? Math.max(0.03, (e.timeStamp - from.t) / 1000) : 1
      mouse.held.vx = from ? Math.max(-1500, Math.min(1500, (e.clientX - from.x) / dt)) : 0
      mouse.held.vy = from ? Math.max(-1300, Math.min(900, (e.clientY - from.y) / dt)) : 0
      mouse.held = null
      document.documentElement.style.cursor = ''
    }
    const noSelect = (e: Event) => { if (mouse.held) e.preventDefault() }

    resize()
    // Also fires when a scrollbar comes or goes, which a window resize event does not.
    const fit = new ResizeObserver(resize)
    fit.observe(canvas)
    if (reduced) {
      // No falling snow, only what has settled.
      redraw.current = () => { find(); paint() }
      paint()
      const id = setTimeout(redraw.current, 800)
      window.addEventListener('scroll', redraw.current, { passive: true })
      const done = redraw.current
      const watch = new MutationObserver(done)
      document.querySelectorAll('[data-ledge]').forEach((el) => watch.observe(el, { attributes: true, attributeFilter: ['data-at'] }))
      return () => {
        clearTimeout(id)
        watch.disconnect()
        window.removeEventListener('scroll', done)
        fit.disconnect()
      }
    }
    const onVisibility = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(frame) }
    raf = requestAnimationFrame(frame)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('selectstart', noSelect)
    return () => {
      cancelAnimationFrame(raf)
      document.documentElement.style.cursor = ''
      fit.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('selectstart', noSelect)
    }
  }, [reduced])

  return <canvas ref={ref} className="snowfall" aria-hidden="true" />
}

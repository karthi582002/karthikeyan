import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { ringBells, wakeBells } from './bells'

export interface Theme { dark: boolean; festive: boolean }
export interface Flight { id: number; vertical: boolean; arriving: boolean; ready: () => void; start: Promise<number>; done: () => void }

/** Christmas dressing is on by itself from 1 December to 6 January. */
function inSeason(d = new Date()) {
  return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6)
}
const read = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key: string, v: string) => { try { localStorage.setItem(key, v) } catch { /* private mode: the choice lasts for this visit */ } }

const saved = read('nexus-festive')
// A choice made in one season should not decide the next one, so it is stored with the year.
const [year, choice] = saved?.split(':') ?? []
const season = String(new Date().getFullYear() - (new Date().getMonth() === 0 ? 1 : 0))
let theme: Theme = { dark: read('nexus-theme') === 'dark', festive: year === season ? choice === 'on' : inSeason() }
let flight: Flight | null = null

const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())
function apply() {
  const root = document.documentElement
  root.toggleAttribute('data-switching', true)
  setTimeout(() => root.removeAttribute('data-switching'), 80)
  root.dataset.theme = theme.dark ? 'dark' : 'light'
  root.toggleAttribute('data-festive', theme.festive)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.dark ? '#101826' : '#ffffff')
}
apply()

/** 3D scenes on screen register here, so they can redraw in the new look before it is revealed. */
export const visibleScenes = new Set<() => void>()
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

let busy = false
export const isBusy = () => busy

/** Swaps the theme and reveals the new page with a moving edge. */
async function change(next: Theme, reveal: (root: HTMLElement) => Animation) {
  const swap = async () => {
    theme = next
    flushSync(() => { apply(); notify() })
    // The scenes live in their own React root and commit a moment later.
    await wait(40)
    for (const draw of [...visibleScenes]) { try { draw() } catch { /* a scene on its way out */ } }
    await wait(16)
  }
  if (!document.startViewTransition || calm()) {
    document.documentElement.toggleAttribute('data-fading', !calm())
    await swap()
    setTimeout(() => document.documentElement.removeAttribute('data-fading'), 600)
    return
  }
  const vt = document.startViewTransition(swap)
  try {
    await vt.ready
    reveal(document.documentElement)
    await vt.finished
  } catch { /* skipped by the browser: the theme has still changed */ }
}

export async function toggleDark(from?: HTMLElement) {
  if (busy) return
  busy = true
  const r = from?.getBoundingClientRect()
  const x = r ? r.left + r.width / 2 : window.innerWidth
  const y = r ? r.top + r.height / 2 : 0
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const next = { ...theme, dark: !theme.dark }
  write('nexus-theme', next.dark ? 'dark' : 'light')
  try {
    await change(next, (root) => root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
      { duration: 850, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', fill: 'both', pseudoElement: '::view-transition-new(root)' },
    ))
  } finally { busy = false }
}

export const FLIGHT_MS = 4800
/** How far past each edge the sleigh starts and ends, as a share of the screen. */
export const OVERSHOOT = 0.62

/** Santa crosses the screen and the season changes behind him: sideways on wide screens, downward on tall ones. */
export async function toggleFestive() {
  if (busy) return
  busy = true
  const next = { ...theme, festive: !theme.festive }
  write('nexus-festive', `${season}:${next.festive ? 'on' : 'off'}`)
  try {
    if (calm()) return await change(next, () => null as never)
    const vertical = window.innerWidth < 900 && window.innerHeight > window.innerWidth
    let ready = () => {}
    let begin = (_: number) => {}
    let begun = false
    const go = () => { if (!begun) { begun = true; begin(performance.now()); ringBells(FLIGHT_MS / 1000) } }
    const loaded = new Promise<void>((r) => { ready = r })
    const start = new Promise<number>((r) => { begin = r })
    const landed = new Promise<void>((done) => {
      flight = { id: Date.now(), vertical, arriving: next.festive, ready, start, done }
      notify()
    })
    wakeBells()
    await Promise.race([loaded, wait(2500)])
    const span = 1 + OVERSHOOT * 2
    await Promise.all([
      change(next, (root) => {
        go()
        const slant = vertical ? 5 : 7
        const edge = (p: number) => (vertical
          ? `polygon(0 0, 100% 0, 100% ${p - slant}%, 0 ${p + slant}%)`
          : `polygon(0 0, ${p + slant}% 0, ${p - slant}% 100%, 0 100%)`)
        return root.animate(
          { clipPath: [edge(-slant), edge(100 + slant)] },
          { duration: FLIGHT_MS / span, delay: (FLIGHT_MS * OVERSHOOT) / span, fill: 'both', pseudoElement: '::view-transition-new(root)' },
        )
      }).then(go),
      Promise.race([landed, wait(FLIGHT_MS + 3000)]),
    ])
  } finally {
    flight = null
    busy = false
    notify()
  }
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const useTheme = () => useSyncExternalStore(subscribe, () => theme)
export const useFlight = () => useSyncExternalStore(subscribe, () => flight)

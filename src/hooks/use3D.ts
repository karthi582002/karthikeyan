import { useSyncExternalStore } from 'react'

/**
 * Whether this device should run the live 3D. It needs WebGL and a graphics
 * chip behind it: without one the browser draws every pixel on the processor
 * and the whole page drags. Such devices get the finished pictures instead.
 * (localStorage "nexus-3d" = "on" forces it, for testing.)
 */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i
const stored = (area: () => Storage, key: string) => { try { return area().getItem(key) } catch { return null } }
let able: boolean | null = null
let crawling = stored(() => sessionStorage, 'nexus-slow') === 'yes'
const listeners = new Set<() => void>()

export function has3D() {
  if (able === null) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2')
      const info = gl?.getExtension('WEBGL_debug_renderer_info')
      const chip = String(gl && gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
      const forced = stored(() => localStorage, 'nexus-3d') === 'on'
      able = !!gl && (forced || !SOFTWARE.test(chip))
      if (forced) crawling = false
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      able = false
    }
  }
  return able && !crawling
}

/** Called when live scenes turn out to be hopelessly slow here. Lasts until the tab is closed. */
export function giveUp3D() {
  if (crawling || stored(() => localStorage, 'nexus-3d') === 'on') return
  crawling = true
  try { sessionStorage.setItem('nexus-slow', 'yes') } catch { /* lasts for this page */ }
  listeners.forEach((l) => l())
}
export const use3D = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, has3D)

/** Scenes start one after another, in quiet moments, so scrolling never waits for several at once. */
let line = Promise.resolve()
export function whenQuiet(start: () => void) {
  let wanted = true
  line = line.then(() => new Promise<void>((next) => {
    if (!wanted) return next()
    const go = () => { if (wanted) start(); setTimeout(next, wanted ? 260 : 0) }
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 500 })
    else setTimeout(go, 60)
  }))
  return () => { wanted = false }
}

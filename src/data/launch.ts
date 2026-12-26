import { clusters } from './skills'

/** The rocket from the engine up. `apart` and `built` are the heights of each part before and after it locks on. */
export const parts = [
  { name: 'Programming', apart: 0.95, built: 0.95, side: 1 },
  { name: 'Databases', apart: 2.65, built: 2.04, side: -1 },
  { name: 'Backend', apart: 4.25, built: 3.19, side: 1 },
  { name: 'Data Engineering', apart: 5.85, built: 4.25, side: -1 },
  { name: 'Big Data', apart: 7.45, built: 5.31, side: 1 },
  { name: 'Cloud', apart: 9.1, built: 6.47, side: -1 },
  { name: 'Data Architecture', apart: 11.05, built: 7.9, side: 1 },
].map((p) => ({ ...p, skills: clusters.find((c) => c.name === p.name)!.skills }))

const clamp = (v: number) => Math.max(0, Math.min(1, v))
/** The scroll is split in two: seven parts lock together, then the rocket goes. */
/** Height of the skills panel over the rocket on phones, in pixels. The stylesheet uses the same value. */
export const PANEL = 236
export const READY = 0.64
export const lockedAt = (p: number) => clamp((p - 0.05) / 0.55) * 6
export const scrollForPart = (i: number) => 0.05 + (i / 6) * 0.55
export const liftAt = (p: number) => clamp((p - 0.68) / 0.32)

/** Shared by the page and the 3D scene, so names, lines and rocket move on the same frame. */
export const rocket = {
  /** Where the sequence is now, 0 to 1. Follows the scroll unless the launch button is playing. */
  shown: 0,
  pinned: false,
  /** When the button was pressed, or 0. */
  played: 0,
  /** Turning speed left over from a drag. */
  push: 0,
  /** Held arrow key: -1, 0 or 1. */
  hold: 0,
  stacked: false,
  hot: new Set<number>(),
  anchors: parts.map(() => ({ x: 0, y: 0 })),
  onFrame: null as null | (() => void),
}
const GATHER = 1300
const FLY = 5200
const HOLD = 1500
/** Where a button launch has got to, or null once it is over. */
export function playing(now: number) {
  if (!rocket.played) return null
  const t = now - rocket.played
  if (t > GATHER + FLY + HOLD) { rocket.played = 0; return null }
  return t < GATHER ? 0.67 : 0.68 + 0.32 * Math.min(1, (t - GATHER) / FLY)
}

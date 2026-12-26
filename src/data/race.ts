/** The closing scene in four beats: the car is put together, it races, it comes in and brakes, and then the words appear. */
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

export const BUILT = 0.27
export const GO = 0.35
export const ARRIVE = 0.7
export const WORDS = 0.86
export type Beat = 'build' | 'grid' | 'race' | 'words'
export const beatAt = (p: number): Beat => (p >= WORDS ? 'words' : p >= GO ? 'race' : p >= BUILT ? 'grid' : 'build')

/** Progress of the k-th of six assembly steps. */
export const fitted = (p: number, k: number) => smooth(p, 0.015 + k * 0.038, 0.075 + k * 0.038)
/** How fast the ground goes by, 0 to 1. */
export const paceAt = (p: number) => smooth(p, GO, 0.45) * (1 - smooth(p, 0.76, WORDS))
/** Nitro is lit for the run and again for the way in. */
export const nitroAt = (p: number) => Math.max(smooth(p, 0.41, 0.46) * (1 - smooth(p, 0.68, 0.7)), smooth(p, ARRIVE, 0.705) * (1 - smooth(p, 0.76, 0.81)))
/** Where the car is along the track, relative to the camera. It leaves on the left and comes back in from the right. */
export function placeAt(p: number) {
  if (p < 0.4) return 0
  if (p < 0.6) return -2.4 * smooth(p, 0.4, 0.5)
  if (p < ARRIVE) return -2.4 - 46 * ((p - 0.6) / (ARRIVE - 0.6)) ** 2.2
  return 48 * (1 - smooth(p, ARRIVE - 0.05, WORDS + 0.01)) ** 1.7
}
export const brakeAt = (p: number) => smooth(p, 0.775, 0.815) * (1 - smooth(p, WORDS - 0.01, WORDS + 0.04))

export const race = {
  /** Where the sequence is now. Follows the scroll unless the button is playing. */
  shown: 0,
  pinned: false,
  played: 0,
  /** Extra revs from tapping the car, fading out. */
  rev: 0,
  /** Turned by dragging, in radians. */
  turn: 0,
  dragging: false,
  /** Steering input, -1 to 1, and where in the road the car has got to. */
  steer: 0,
  lane: 0,
  live: false,
  onFrame: null as null | (() => void),
}
const LINE_UP = 1100
const RUN = 7200
export function playing(now: number) {
  if (!race.played) return null
  const t = now - race.played
  if (t > LINE_UP + RUN + 500) { race.played = 0; return null }
  return t < LINE_UP ? 0.31 : 0.31 + 0.69 * clamp((t - LINE_UP) / RUN)
}

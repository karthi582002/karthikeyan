/**
 * How far a tall section has been scrolled, 0 to 1. It is measured against the
 * part that stays in place, not the window: on phones the window changes height
 * when the address bar hides, which would make the animation jump.
 */
const held = (track: HTMLElement) => track.querySelector<HTMLElement>('[data-pin]')?.offsetHeight ?? window.innerHeight
export function trackProgress(track: HTMLElement) {
  const r = track.getBoundingClientRect()
  return Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - held(track))))
}
export function scrollInTrack(track: HTMLElement, p: number) {
  const r = track.getBoundingClientRect()
  window.scrollTo({ top: r.top + window.scrollY + p * (r.height - held(track)), behavior: 'smooth' })
}

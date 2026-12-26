import { useSyncExternalStore } from 'react'

export function useMedia(query: string) {
  return useSyncExternalStore((notify) => {
    const m = window.matchMedia(query)
    m.addEventListener('change', notify)
    return () => m.removeEventListener('change', notify)
  }, () => window.matchMedia(query).matches)
}
/** Phones and upright tablets, which get the vertical story. Matches the stylesheet. */
export const usePortrait = () => useMedia('(max-width: 1100px) and (orientation: portrait)')
/** Screens that show the rocket's skills below it instead of beside it. */
export const useStacked = () => useMedia('(max-width: 899px), (max-width: 1100px) and (orientation: portrait)')
/** Fingers rather than a mouse, which decides whether hints say tap or click. */
export const useTouch = () => useMedia('(hover: none), (pointer: coarse)')
/** Too short to hold a pinned hero, such as a phone on its side. */
export const useShort = () => useMedia('(max-height: 559px)')

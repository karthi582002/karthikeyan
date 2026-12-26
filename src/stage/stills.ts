import type { SceneName } from './types'

/**
 * Rendered from the same scenes with /studio.html, once by day and once by night.
 * `start` and `tower-start` are the opening frames of the story; `story` and `tower` are the finished dashboard.
 */
const files = import.meta.glob<string>('../assets/stills/*.webp', { eager: true, import: 'default' })
export const still = (name: SceneName | 'start' | 'tower-start', dark: boolean) => files[`../assets/stills/${name}${dark ? '-night' : ''}.webp`]

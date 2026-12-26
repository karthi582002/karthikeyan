import { preloadSanta } from './SantaLayer'
import { toggleDark, toggleFestive, useTheme } from '../../hooks/useTheme'

export function ThemeToggles() {
  const { dark, festive } = useTheme()
  return (
    <div className="toggles">
      <button aria-label="Christmas theme" aria-pressed={festive} title={festive ? 'Turn off Christmas theme' : 'Turn on Christmas theme'} onClick={() => void toggleFestive()} onPointerEnter={preloadSanta}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3.6 10.4 7 9.5 6.1 6.1M20.4 13.6l-3.4.9.9 3.4M20.4 10.4 17 9.5l.9-3.4M3.6 13.6l3.4.9-.9 3.4" /></svg>
      </button>
      <button aria-label="Dark mode" aria-pressed={dark} title={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={(e) => void toggleDark(e.currentTarget)}>
        {dark
          ? <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7" /></svg>
          : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7Z" /></svg>}
      </button>
    </div>
  )
}

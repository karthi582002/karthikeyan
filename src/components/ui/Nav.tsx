import { useEffect, useRef, useState } from 'react'
import { navigation, profile } from '../../data/profile'
import { Glyph } from './Glyph'
import { Lights } from './Lights'
import { ThemeToggles } from './ThemeToggles'
import { useTheme } from '../../hooks/useTheme'
import { ResumeButton } from './Button'

export function Nav() {
  const { festive } = useTheme()
  const [active, setActive] = useState('home')
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const read = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      let current = 'home'
      // Experience and the closing note have no link of their own, so nothing is marked there.
      for (const id of [...navigation.map((n) => n.id).slice(0, -1), 'experience', 'beyond', 'contact']) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) current = id
      }
      if (max - window.scrollY < 4) current = 'contact'
      setActive(current)
      setScrolled(window.scrollY > 24)
    }
    read()
    window.addEventListener('scroll', read, { passive: true })
    window.addEventListener('resize', read)
    return () => {
      window.removeEventListener('scroll', read)
      window.removeEventListener('resize', read)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    const wide = window.matchMedia('(min-width: 1240px)')
    const onWide = () => wide.matches && setOpen(false)
    document.documentElement.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    wide.addEventListener('change', onWide)
    return () => {
      document.documentElement.style.overflow = ''
      window.removeEventListener('keydown', onKey)
      wide.removeEventListener('change', onWide)
    }
  }, [open])

  const items = navigation.map((n) => (
    <a key={n.id} href={`#${n.id}`} aria-current={active === n.id ? 'true' : undefined} onClick={() => setOpen(false)}>{n.label}</a>
  ))

  return (
    <header className={`nav ${scrolled || open ? 'is-solid' : ''}`}>
      <div className="wrap nav-row">
        <a className="nav-brand" href="#home" onClick={() => setOpen(false)}><Glyph className="w-9" />{profile.brand}</a>
        <nav className="nav-links" aria-label="Sections">{items}</nav>
        <ThemeToggles />
        <div className="nav-resume"><ResumeButton variant="small" label="Resume" /></div>
        <button ref={toggle} className="nav-toggle" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
      </div>
      {festive && !open && <Lights />}
      <div id="menu" className="menu" hidden={!open}>
        <nav className="wrap" aria-label="Menu">{items}<div className="mt-6"><ResumeButton /></div></nav>
      </div>
    </header>
  )
}

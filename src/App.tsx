import { useSmoothScroll } from './hooks/useSmoothScroll'
import { useTheme } from './hooks/useTheme'
import { Snowfall } from './components/ui/Snowfall'
import { SantaLayer } from './components/ui/SantaLayer'
import { Strip } from './components/ui/Strip'
import { useScrollMotion } from './hooks/useScrollMotion'
import { Nav } from './components/ui/Nav'
import { Hero } from './components/sections/Hero'
import { About } from './components/sections/About'
import { DataFlow } from './components/sections/DataFlow'
import { Medallion } from './components/sections/Medallion'
import { Backend } from './components/sections/Backend'
import { Projects } from './components/sections/Projects'
import { Skills } from './components/sections/Skills'
import { Experience } from './components/sections/Experience'
import { Contact } from './components/sections/Contact'

export default function App() {
  useSmoothScroll()
  useScrollMotion()
  const { dark, festive } = useTheme()
  return (
    <>
      <a className="skip" href="#about">Skip to content</a>
      <Nav />
      {festive && <Snowfall dark={dark} />}
      <SantaLayer />
      <main>
        <Hero />
        <About />
        <DataFlow />
        <Medallion />
        <Backend />
        <Projects />
        <Strip />
        <Skills />
        <Experience />
        <Contact />
      </main>
    </>
  )
}

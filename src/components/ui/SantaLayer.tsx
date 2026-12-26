import { lazy, Suspense, useEffect } from 'react'
import { use3D } from '../../hooks/use3D'
import { useFlight, useTheme } from '../../hooks/useTheme'

const load = () => import('../../stage/SantaFlight')
const SantaFlight = lazy(load)
export const preloadSanta = () => { void load() }

/** Empty until someone presses the snowflake. */
export function SantaLayer() {
  const flight = useFlight()
  const { dark } = useTheme()
  const live = use3D()
  // Without WebGL there is no sleigh to wait for, so the theme just changes.
  useEffect(() => { if (flight && !live) { flight.ready(); flight.done() } }, [flight, live])
  return flight && live && <Suspense fallback={null}><SantaFlight key={flight.id} flight={flight} dark={dark} /></Suspense>
}

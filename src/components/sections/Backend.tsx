import { useScrollStep } from '../../hooks/useScrollStep'
import { backendLayers } from '../../data/architecture'
import { Stage } from '../ui/Stage'
import { Title } from '../ui/Title'

export function Backend() {
  const { ref, step: layer, pick: setLayer, auto } = useScrollStep<HTMLDivElement>(7, 3)
  const current = backendLayers[layer]
  return (
    <section id="backend" className="backend">
      <div className="wrap backend-grid" ref={ref}>
        <div className="backend-intro">
          <Title lines={['Architecting', 'the systems', 'behind the data.']} />
          <div className="backend-detail" aria-live={auto ? 'off' : 'polite'}>
            <h3>{current.name}</h3>
            <p>{current.body}</p>
            <p className="backend-handles">Handles {current.handles.replace(/^(?!API)./, (c) => c.toLowerCase())}</p>
          </div>
        </div>
        <Stage name="backend" active={layer} onSelect={setLayer} className="is-clickable" label="A glass tower of seven floors, from the client application at the top to PostgreSQL at the base. Requests travel down one side and answers return up the other." />
        <ol className="backend-list">
          {backendLayers.map((l, i) => (
            <li key={l.name}><button aria-pressed={layer === i} onClick={() => setLayer(i)}>{l.name}</button></li>
          ))}
        </ol>
      </div>
    </section>
  )
}

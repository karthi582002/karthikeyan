import { useScrollStep } from '../../hooks/useScrollStep'
import { medallion } from '../../data/architecture'
import { Stage } from '../ui/Stage'
import { Title } from '../ui/Title'

const FACTS = [['Purpose', 'purpose'], ['Characteristics', 'characteristics'], ['Typical transformations', 'transformations'], ['Technical concepts', 'concepts']] as const

export function Medallion() {
  const { ref, step: layer, pick: setLayer, auto } = useScrollStep<HTMLDivElement>(3)
  const current = medallion[layer]
  return (
    <section id="medallion" className="medallion">
      <div className="wrap">
        <Title className="text-center" lines={['Raw. Refined.', 'Ready for intelligence.']} />
        <p className="medallion-lede">Medallion architecture, from my hands-on practice with Azure and Databricks. Select a layer to lift it.</p>
        <div ref={ref}><Stage name="medallion" active={layer} onSelect={setLayer} className="is-clickable" label="Three rising steps: a bronze tray of scattered chips, a silver tray of even rows, and a gold tray holding a star schema." /></div>
        <div className="layers" role="group" aria-label="Medallion layers">
          {medallion.map((m, i) => (
            <button key={m.name} data-layer={m.name} aria-pressed={layer === i} onClick={() => setLayer(i)}>
              <strong>{m.name}</strong>
              <span>{m.summary}</span>
            </button>
          ))}
        </div>
        <dl className="facts" aria-live={auto ? 'off' : 'polite'}>
          {FACTS.map(([label, key]) => <div key={key}><dt>{label}</dt><dd>{current[key]}</dd></div>)}
        </dl>
      </div>
    </section>
  )
}

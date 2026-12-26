import { useState } from 'react'
import { pipelineStages } from '../../data/architecture'
import { Stage } from '../ui/Stage'
import { Title } from '../ui/Title'

export function DataFlow() {
  const [step, setStep] = useState(-1)
  const tracing = step >= 0
  const last = pipelineStages.length - 1
  const current = pipelineStages[Math.max(0, step)]

  return (
    <section id="data" className="data">
      <div className="wrap data-head">
        <Title lines={['Data, in motion.']} />
        <div>
          <p className="lede">Building structured workflows from fragmented enterprise information.</p>
          <p>At Tech Panda, seven branches generate operational information through ERP, CRM and Tally-related systems. My work is to streamline it and prepare useful datasets and insights.</p>
        </div>
      </div>
      <Stage
        name="data" active={step} className={`data-stage ${tracing ? 'is-tracing' : ''}`}
        label="Seven branches of ERP, CRM and Tally-related records converge and pass through ingestion, cleaning, transformation, validation, central datasets, analytics and insights."
      />
      <div className="wrap">
        <div className="steps" role="group" aria-label="Pipeline stages">
          {pipelineStages.map((s, i) => (
            <button key={s.label} aria-pressed={step === i} data-done={tracing && i < step} onClick={() => setStep(i)}><i />{s.label}</button>
          ))}
        </div>
        <div className="trace">
          <div className="trace-text" aria-live="polite">
            <h3>{tracing ? current.title : 'Follow one record from a branch to a decision'}</h3>
            <p>{tracing ? current.body : 'Trace the data moves the view through all eight stages, one step at a time, at your pace.'}</p>
          </div>
          <div className="trace-actions">
            {!tracing && <button className="btn btn-solid" onClick={() => setStep(0)}><span>Trace the data</span></button>}
            {tracing && <>
              <button className="btn btn-line" disabled={step === 0} onClick={() => setStep(step - 1)}><span>Back</span></button>
              {step < last && <button className="btn btn-solid" onClick={() => setStep(step + 1)}><span>Next stage</span></button>}
              <button className={step === last ? 'btn btn-solid' : 'btn btn-text'} onClick={() => setStep(-1)}><span>See the whole pipeline</span></button>
            </>}
          </div>
        </div>
        <p className="note">A conceptual view of my data integration work, not a diagram of production infrastructure.</p>
      </div>
    </section>
  )
}

import { useScrollStep } from '../../hooks/useScrollStep'
import { catalyst, erp, integration } from '../../data/projects'
import { Stage } from '../ui/Stage'
import { Title } from '../ui/Title'

const Stack = ({ items }: { items: string[] }) => <ul className="stack" aria-label="Built with">{items.map((i) => <li key={i}>{i}</li>)}</ul>

export function Projects() {
  const { ref, step: branch, pick: setBranch, auto } = useScrollStep<HTMLDivElement>(7, 2)
  return (
    <section id="projects" className="projects">
      <article className="flagship">
        <div className="wrap">
          <Title lines={['Multi-Branch Enterprise', 'Data Integration &', 'Analytics Pipeline']} />
        </div>
        <Stage name="flagship" className="flagship-stage" label="Records from the ERP, CRM and Tally-related systems of seven branches pass four steps, Clean, Standardize, Validate and Integrate, and arrive as rows of one central dataset." />
        <p className="wrap note stage-note">Sample records, not real business data.</p>
        <div className="wrap flagship-text">
          <div data-move="left">
            <p className="org">{integration.org}</p>
            <p className="lede">{integration.body}</p>
            <Stack items={integration.stack} />
          </div>
          <ul className="points" data-move="deal">{integration.points.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      </article>

      <article className="wrap erp">
        <div className="erp-text">
          <Title lines={['Centralized', 'ERP Application']} />
          <p className="org">{erp.org}</p>
          <p className="lede">{erp.body}</p>
          <ul className="points" data-move="deal">{erp.points.map((p) => <li key={p}>{p}</li>)}</ul>
          <Stack items={erp.stack} />
        </div>
        <div ref={ref}>
          <Stage name="erp" active={branch} onSelect={setBranch} className="is-clickable" label="A round building with seven separate wings around one PostgreSQL core. One wing is lit." />
          <div className="branches">
            <div role="group" aria-label="Sign in as a branch">
              {Array.from({ length: 7 }, (_, i) => <button key={i} aria-label={`Branch ${i + 1}`} aria-pressed={branch === i} onClick={() => setBranch(i)}>{i + 1}</button>)}
            </div>
            <p aria-live={auto ? 'off' : 'polite'}>Signed in at branch {branch + 1}, a user reaches that wing’s records and no other.</p>
          </div>
        </div>
      </article>

      <article className="catalyst">
        <div className="wrap catalyst-grid">
          <Stage name="catalyst" label="A phone showing a conversation, joined by one ribbon to a cut-glass AI service and a data store." />
          <div data-move="right">
            <Title lines={[catalyst.title]} />
            <p className="org">{catalyst.subtitle}</p>
            <p className="lede">{catalyst.body}</p>
            <Stack items={catalyst.stack} />
            <a className="link" href={catalyst.source} target="_blank" rel="noreferrer">View source code</a>
          </div>
        </div>
      </article>
    </section>
  )
}

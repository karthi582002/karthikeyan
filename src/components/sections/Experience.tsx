import { education, experience, type Entry } from '../../data/experience'
import { beyond } from '../../data/profile'
import { Stage } from '../ui/Stage'
import { Title } from '../ui/Title'

const Row = ({ e }: { e: Entry }) => (
  <li>
    <p className="row-year" data-move="left" aria-hidden="true">{e.year}</p>
    <div className="row-main" data-move="rise">
      <p className="row-dates">{e.dates}</p>
      <h3>{e.place}</h3>
      <p className="row-role">{e.role}</p>
      {e.note && <p className="row-note">{e.note}</p>}
      {e.body && <p className="row-body">{e.body}</p>}
    </div>
    {e.work && <div className="row-work" data-move="deal">{e.work.map((w) => <div key={w.title}><h4>{w.title}</h4><p>{w.body}</p></div>)}</div>}
  </li>
)

export function Experience() {
  return (
    <>
      <section id="experience" className="experience">
        <div className="wrap">
          <div className="experience-head">
            <Title lines={['Professional', 'experience']} />
            <Stage name="climb" label="Four white steps marked 2023 to 2026. A metal ring climbs them as you scroll." />
          </div>
          <ol className="rows">{experience.map((e) => <Row key={e.place} e={e} />)}</ol>
          <Title as="h3" className="education-title" lines={['Education']} />
          <ol className="rows rows-small">{education.map((e) => <Row key={e.place} e={e} />)}</ol>
        </div>
      </section>
      <section id="beyond" className="beyond">
        <div className="wrap beyond-grid">
          <Stage name="align" label="Three rings that turn into line as you scroll." />
          <div>
            <Title lines={['Beyond the', 'architecture.']} />
            {beyond.map((p) => <p key={p} data-move="rise">{p}</p>)}
          </div>
        </div>
      </section>
    </>
  )
}

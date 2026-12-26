import { disciplines } from '../../data/profile'
import { Stage } from '../ui/Stage'
import { Title } from '../ui/Title'

export function About() {
  return (
    <section id="about" className="about">
      <div className="wrap">
        <Title lines={['Two engineering disciplines.', 'One connected perspective.']} />
        <div className="about-grid">
          <div className="about-side about-data" data-move="left">
            <h3>{disciplines.data.title}</h3>
            <p>{disciplines.data.body}</p>
          </div>
          <Stage name="about" label="A flowing ribbon, for data, looped through an open white frame, for backend systems." />
          <div className="about-side about-backend" data-move="right">
            <h3>{disciplines.backend.title}</h3>
            <p>{disciplines.backend.body}</p>
          </div>
        </div>
        <p className="about-statement" data-move="grow">{disciplines.statement}</p>
      </div>
    </section>
  )
}

const N = 26
const COLORS = ['#e0525d', '#f0b94a', '#3fae7c', '#6fb8ea']
const y = (x: number) => 5 + Math.abs(Math.sin((x / 100) * Math.PI * 6.5)) * 13

/** A string of bulbs under the navigation bar. */
export function Lights() {
  const wire = Array.from({ length: 201 }, (_, i) => `${i ? 'L' : 'M'}${(i / 2).toFixed(1)} ${y(i / 2).toFixed(2)}`).join('')
  return (
    <div className="lights" aria-hidden="true">
      <svg viewBox="0 0 100 24" preserveAspectRatio="none"><path d={wire} vectorEffect="non-scaling-stroke" /></svg>
      {Array.from({ length: N }, (_, i) => {
        const x = ((i + 0.5) / N) * 100
        return <i key={i} style={{ left: `${x}%`, top: y(x) - 1, color: COLORS[i % 4], animationDelay: `${(i % 7) * -0.55}s` }} />
      })}
    </div>
  )
}

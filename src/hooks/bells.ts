/** Sleigh bells and the opening line of "Jingle Bells" (James Pierpont, 1857), synthesized on the spot. */
let ctx: AudioContext | null = null

/** Browsers only allow sound that begins with a click, so this runs in the click itself. */
export function wakeBells() {
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
  } catch { /* no audio on this device: he flies in silence */ }
}

export function ringBells(seconds: number) {
  if (!ctx) return
  const ac = ctx
  const t0 = ac.currentTime + 0.06
  const out = ac.createGain()
  // Comes in as he approaches and fades as he leaves.
  out.gain.setValueAtTime(0.0001, t0)
  out.gain.exponentialRampToValueAtTime(0.3, t0 + 0.7)
  out.gain.setValueAtTime(0.3, t0 + seconds - 1.2)
  out.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds + 0.5)
  out.connect(ac.destination)

  const chime = (at: number, hz: number, level: number, tail: number) => {
    for (const [ratio, share] of [[1, 1], [2.76, 0.42], [5.4, 0.2]]) {
      const o = ac.createOscillator()
      const g = ac.createGain()
      o.frequency.value = hz * ratio
      g.gain.setValueAtTime(level * share, at)
      g.gain.exponentialRampToValueAtTime(0.0001, at + tail / Math.sqrt(ratio))
      o.connect(g).connect(out)
      o.start(at)
      o.stop(at + tail)
    }
  }
  const beat = seconds / 17
  // [semitones above E5, beats]
  const tune: [number, number][] = [[0, 1], [0, 1], [0, 2], [0, 1], [0, 1], [0, 2], [0, 1], [3, 1], [-4, 1.5], [-2, 0.5], [0, 4]]
  let at = t0 + beat * 0.6
  for (const [step, length] of tune) {
    chime(at, 659.25 * 2 ** (step / 12), 0.2, 0.9)
    at += length * beat
  }
  // The harness: a handful of tiny bells shaken on every half beat.
  const noise = ac.createBuffer(1, ac.sampleRate * 0.12, ac.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
  for (let k = 0; k * beat * 0.5 < seconds; k++) {
    const src = ac.createBufferSource()
    const band = ac.createBiquadFilter()
    const g = ac.createGain()
    src.buffer = noise
    band.type = 'bandpass'
    band.frequency.value = 7600 + (k % 3) * 700
    band.Q.value = 5
    g.gain.value = k % 2 ? 0.2 : 0.38
    src.connect(band).connect(g).connect(out)
    src.start(t0 + k * beat * 0.5)
  }
}

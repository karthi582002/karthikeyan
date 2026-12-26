import { liftAt, lockedAt, READY } from '../data/launch'
import { brakeAt, fitted, GO, nitroAt, paceAt } from '../data/race'

/**
 * The sound of the rocket and the car, made on the spot: a two-voice engine, a
 * rush of air for nitro and thrust, a deep rumble, tires under braking, and a
 * click for each part that is fitted. Browsers allow it only after the visitor
 * has clicked, tapped or pressed a key somewhere on the page.
 */
interface Rig { ac: AudioContext; out: GainNode; low: OscillatorNode; high: OscillatorNode; tone: BiquadFilterNode; engine: GainNode; depth: GainNode; hiss: GainNode; hissBand: BiquadFilterNode; tires: GainNode; rumble: GainNode; depths: BiquadFilterNode }
let rig: Rig | null = null
let fittedBefore = 0
let quietAt = 0
let last = -1

function noise(ac: AudioContext) {
  const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const s = ac.createBufferSource()
  s.buffer = b
  s.loop = true
  return s
}

function build(): Rig {
  const ac = new AudioContext()
  const out = ac.createGain()
  out.gain.value = 0
  const squash = ac.createDynamicsCompressor()
  out.connect(squash).connect(ac.destination)

  const engine = ac.createGain()
  const tone = ac.createBiquadFilter()
  const grit = ac.createWaveShaper()
  const curve = new Float32Array(257)
  for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i / 128 - 1) * 2.6)
  grit.curve = curve
  tone.type = 'lowpass'
  tone.Q.value = 1.4
  engine.gain.value = 0
  const low = ac.createOscillator()
  const high = ac.createOscillator()
  low.type = high.type = 'sawtooth'
  const highLevel = ac.createGain()
  highLevel.gain.value = 0.45
  low.connect(grit)
  high.connect(highLevel).connect(grit)
  // The uneven beat that makes it an engine and not a tone.
  const beat = ac.createOscillator()
  const depth = ac.createGain()
  beat.frequency.value = 27
  depth.gain.value = 0
  beat.connect(depth).connect(engine.gain)
  grit.connect(tone).connect(engine).connect(out)

  const hiss = ac.createGain()
  const hissBand = ac.createBiquadFilter()
  hissBand.type = 'bandpass'
  hissBand.Q.value = 0.7
  hiss.gain.value = 0
  const air = noise(ac)
  air.connect(hissBand).connect(hiss).connect(out)

  const tires = ac.createGain()
  const squeal = ac.createBiquadFilter()
  squeal.type = 'bandpass'
  squeal.frequency.value = 1150
  squeal.Q.value = 9
  tires.gain.value = 0
  const rubber = noise(ac)
  rubber.connect(squeal).connect(tires).connect(out)

  const rumble = ac.createGain()
  const depths = ac.createBiquadFilter()
  depths.type = 'lowpass'
  depths.frequency.value = 90
  rumble.gain.value = 0
  const ground = noise(ac)
  ground.connect(depths).connect(rumble).connect(out)
  ;[low, high, beat, air, rubber, ground].forEach((n) => n.start())
  return { ac, out, low, high, tone, engine, depth, hiss, hissBand, tires, rumble, depths }
}

/** Call from a click: this is what makes sound possible. */
export function wakeEngine() {
  try {
    rig ??= build()
    void rig.ac.resume()
  } catch { /* no audio on this device */ }
}

function clack(r: Rig) {
  const t = r.ac.currentTime
  for (const [hz, level, tail] of [[190, 0.5, 0.09], [1850, 0.16, 0.05], [2900, 0.1, 0.12]]) {
    const o = r.ac.createOscillator()
    const g = r.ac.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(hz, t)
    o.frequency.exponentialRampToValueAtTime(hz * 0.6, t + tail)
    g.gain.setValueAtTime(level, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + tail)
    o.connect(g).connect(r.out)
    o.start(t)
    o.stop(t + tail)
  }
}

function level(r: Rig, on: boolean) {
  const now = r.ac.currentTime
  const near = on && now < quietAt && r.ac.state === 'running'
  r.out.gain.setTargetAtTime(near ? 0.5 : 0, now, near ? 0.05 : 0.45)
  return near
}

function beep(r: Rig, hz: number, tail: number) {
  const t = r.ac.currentTime
  const o = r.ac.createOscillator()
  const g = r.ac.createGain()
  o.frequency.value = hz
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.3, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + tail)
  o.connect(g).connect(r.out)
  o.start(t)
  o.stop(t + tail)
}

/** Three short tones and a long one, spread over the moments before lift-off. */
const COUNT = [READY - 0.015, READY, READY + 0.015, READY + 0.035]
let lockedBefore = 0
let lastRocket = -1
export function driveRocket(p: number, on: boolean) {
  const parts = Math.floor(lockedAt(p) + 0.06)
  const [wasLocked, was] = [lockedBefore, lastRocket]
  lockedBefore = parts
  lastRocket = p
  if (!rig) return
  const r = rig
  const now = r.ac.currentTime
  if (Math.abs(p - was) > 0.0004) quietAt = now + 2.2
  if (!level(r, on)) return
  if (parts > wasLocked) clack(r)
  COUNT.forEach((c, i) => { if (was >= 0 && was < c && p >= c && p - was < 0.1) beep(r, i === 3 ? 1240 : 830, i === 3 ? 0.55 : 0.16) })
  const lift = liftAt(p)
  const roar = Math.min(1, lift / 0.16) * (1 - Math.max(0, (lift - 0.72) / 0.28) * 0.85)
  r.engine.gain.setTargetAtTime(0, now, 0.06)
  r.depth.gain.setTargetAtTime(0, now, 0.06)
  r.tires.gain.setTargetAtTime(0, now, 0.06)
  r.rumble.gain.setTargetAtTime(roar * 1.5, now, 0.09)
  r.depths.frequency.setTargetAtTime(110 + roar * 420, now, 0.12)
  r.hiss.gain.setTargetAtTime(roar * 0.22, now, 0.1)
  r.hissBand.frequency.setTargetAtTime(520 + lift * 1500, now, 0.15)
}

/** Follows the scene every frame. `rev` is an extra push from tapping the car. */
export function driveEngine(p: number, rev: number, on: boolean) {
  const parts = [0, 1, 2, 3, 4, 5].filter((k) => fitted(p, k) > 0.96).length
  const wasFitted = fittedBefore
  fittedBefore = parts
  if (!rig) return
  const r = rig
  const now = r.ac.currentTime
  // Someone reading the page should not have an engine running behind it.
  if (Math.abs(p - last) > 0.0004 || rev > 0.03) quietAt = now + 2.2
  last = p
  if (!level(r, on)) return
  r.rumble.gain.setTargetAtTime(0, now, 0.1)
  if (parts > wasFitted && p < GO) clack(r)

  const pace = paceAt(p)
  const nitro = nitroAt(p)
  const running = Math.max(0, Math.min(1, (p - 0.25) / 0.03))
  // Four gears up through the run; each change drops the revs.
  const box = Math.max(0, Math.min(3.999, (p - GO) / 0.075))
  const gear = p > GO ? 0.42 + 0.58 * (box % 1) : 0
  const blip = p > 0.28 && p < GO ? 0.42 * Math.abs(Math.sin((p - 0.28) * 90)) : 0
  const revs = Math.max(0.12 + blip, pace * (p > 0.65 ? 0.95 : gear), rev)
  const hz = 46 + revs * 175
  r.low.frequency.setTargetAtTime(hz, now, 0.035)
  r.high.frequency.setTargetAtTime(hz * 2.01, now, 0.035)
  r.tone.frequency.setTargetAtTime(320 + revs * 2500 + nitro * 900, now, 0.05)
  const push = running * (0.12 + revs * 0.26)
  r.engine.gain.setTargetAtTime(push, now, 0.05)
  r.depth.gain.setTargetAtTime(push * 0.45, now, 0.05)
  r.hiss.gain.setTargetAtTime(nitro * 0.5 + pace * 0.07, now, nitro > 0.1 ? 0.04 : 0.2)
  r.hissBand.frequency.setTargetAtTime(900 + nitro * 2100, now, 0.16)
  r.tires.gain.setTargetAtTime(brakeAt(p) * 0.55, now, 0.05)
}

export function stopEngine() {
  if (rig) rig.out.gain.setTargetAtTime(0, rig.ac.currentTime, 0.12)
}

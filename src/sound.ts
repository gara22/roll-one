import { clamp } from './maths'
import type { MouthEvent } from './mouth/mouth'
import type { RollingEvent, Step } from './rolling/rolling'

/** Start pitch, end pitch and length of the little pop that goes with each event. */
const POPS: Record<RollingEvent, [number, number, number]> = {
  rip: [900, 200, 0.08],
  paperOut: [300, 700, 0.12],
  filterUp: [500, 700, 0.05],
  filterNear: [600, 800, 0.04],
  filterDown: [420, 180, 0.09],
  rolled: [240, 520, 0.12],
  sealing: [260, 620, 0.16],
  finished: [200, 900, 0.2],
  jam: [700, 60, 0.35],
}

const RUSTLE: Record<Step, { pitch: number; volume: number }> = {
  paper: { pitch: 1800, volume: 0.28 },
  fill: { pitch: 4200, volume: 0.28 },
  roll: { pitch: 2600, volume: 0.28 },
  lick: { pitch: 500, volume: 0.5 },
  done: { pitch: 900, volume: 0 },
}

interface Tone {
  /** Pitch at the start and at the end. */
  from: number
  to: number
  length: number
  volume: number
  /** Rattles this many times a second. */
  rough?: number
  /** Seconds to wait. */
  after?: number
}

interface Hiss {
  pitch: number
  length: number
  volume: number
  after?: number
}

/** Smoking and drinking, a lighter that is not allowed to light anything, and going through the door. */
export type Noise = MouthEvent | 'strike' | 'open' | 'bump' | 'outside' | 'inside' | 'vehicle' | 'shots' | 'pleased' | 'shudder'

/** Rough stand-ins: how the game should sound is still to be decided (#25). */
const NOISES: Partial<Record<Noise, (Tone | Hiss)[]>> = {
  strike: [{ pitch: 3000, length: 0.08, volume: 0.5 }],
  // The hinges creak.
  open: [{ from: 210, to: 330, length: 0.32, volume: 0.05, rough: 19 }],
  bump: [{ from: 190, to: 70, length: 0.13, volume: 0.6 }],
  // The noise of the pub, which the door cuts off, and the wind after it.
  outside: [
    { pitch: 420, length: 0.3, volume: 0.35 },
    { pitch: 1100, length: 1.6, volume: 0.09, after: 0.25 },
  ],
  inside: [{ pitch: 420, length: 1.3, volume: 0.3 }],
  vehicle: [
    { pitch: 260, length: 1.5, volume: 0.35, after: 0.3 },
    { pitch: 600, length: 0.9, volume: 0.12, after: 0.9 },
  ],
  lightUp: [
    { pitch: 3000, length: 0.08, volume: 0.5 },
    { pitch: 1200, length: 0.5, volume: 0.2, after: 0.1 },
  ],
  cough: [0, 0.24, 0.48].map((after) => ({ pitch: 700, length: 0.16, volume: 0.7, after })),
  exhale: [{ pitch: 900, length: 0.9, volume: 0.13 }],
  spit: [{ pitch: 2600, length: 0.14, volume: 0.4 }],
  burntFingers: [{ from: 700, to: 300, length: 0.2, volume: 0.2 }],
  ashTapped: [0, 0.14].map((after) => ({ from: 900, to: 500, length: 0.04, volume: 0.12, after })),
  ashInBeer: [{ from: 500, to: 220, length: 0.12, volume: 0.2 }],
  putOut: [{ pitch: 4200, length: 0.35, volume: 0.25 }],
  splash: [{ pitch: 1500, length: 0.4, volume: 0.5 }],
  gulp: [{ from: 260, to: 90, length: 0.13, volume: 0.3 }],
  bubbles: Array.from({ length: 12 }, (_, i) => ({ from: 200 + ((i * 67) % 220), to: 500 + ((i * 131) % 400), length: 0.07, volume: 0.09, after: i * 0.06 })),
  burp: [{ from: 150, to: 60, length: 0.95, volume: 0.32, rough: 27 }],
  hiccup: [{ from: 190, to: 110, length: 0.22, volume: 0.16, rough: 30 }],
  drunkHiccup: [{ from: 210, to: 120, length: 0.2, volume: 0.13, rough: 30 }],
  beerGone: [{ pitch: 300, length: 0.09, volume: 0.5 }],
  shots: [0, 0.07, 0.15].map((after) => ({ from: 1500, to: 1250, length: 0.08, volume: 0.13, after })),
  pleased: [{ from: 210, to: 150, length: 0.7, volume: 0.2 }],
  shudder: [{ from: 180, to: 130, length: 0.5, volume: 0.13, rough: 22 }],
  beerCame: [{ from: 170, to: 80, length: 0.1, volume: 0.4 }],
}

const BUZZES: Partial<Record<Noise, number[]>> = {
  bump: [80],
  cough: [60, 60, 60],
  burp: [200],
  burntFingers: [40],
}

/** Sounds made in code. The game works the same without them. */
export class Sound {
  private audio: AudioContext | null = null
  private filter: BiquadFilterNode | null = null
  private volume: GainNode | null = null
  private air: BiquadFilterNode | null = null
  private airVolume: GainNode | null = null
  private crackle: AudioBuffer | null = null

  /** Browsers allow sound only after a tap, so call this on every press and release. */
  unlock() {
    try {
      if (!this.audio) this.start()
      // iOS also stops the sound when the page was in the background.
      if (this.audio?.state !== 'running') void this.audio?.resume().catch(() => {})
    } catch {
      // No sound here.
    }
  }

  play(event: RollingEvent) {
    navigator.vibrate?.(12)
    const audio = this.audio
    if (audio?.state !== 'running') return
    const [from, to, length] = POPS[event]
    this.tone(audio, { from, to, length, volume: 0.25 })
  }

  playNoise(event: Noise) {
    const buzz = BUZZES[event]
    if (buzz) navigator.vibrate?.(buzz)
    const audio = this.audio
    if (audio?.state !== 'running') return
    for (const noise of NOISES[event] ?? [])
      if ('from' in noise) this.tone(audio, noise)
      else this.hiss(audio, noise)
  }

  /** Something was chosen. This may be the very first tap, so it waits until sound is allowed. */
  choose() {
    this.unlock()
    const audio = this.audio
    void audio?.resume().then(() => this.tone(audio, { from: 400, to: 700, length: 0.12, volume: 0.25 }), () => {})
  }

  /** Stops the sounds that go on for as long as something is done. */
  hush() {
    this.breathe(0, 0)
    this.rustle('done', 0)
  }

  /** An official stamp comes down on the desk. */
  stamp() {
    navigator.vibrate?.(35)
    const audio = this.audio
    if (audio?.state !== 'running') return
    this.tone(audio, { from: 150, to: 45, length: 0.16, volume: 0.6 })
    this.hiss(audio, { pitch: 500, length: 0.1, volume: 0.6 })
  }

  /** The air through the cigarette. `inhaling` and `lungs` run from 0 to 1. */
  breathe(inhaling: number, lungs: number) {
    if (!this.audio || !this.air || !this.airVolume) return
    const now = this.audio.currentTime
    this.airVolume.gain.setTargetAtTime(inhaling > 0.05 ? 0.05 + inhaling * 0.09 : 0, now, 0.06)
    this.air.frequency.setTargetAtTime(900 + lungs * 1500, now, 0.05)
  }

  private tone(audio: AudioContext, { from, to, length, volume, rough, after = 0 }: Tone) {
    const now = audio.currentTime + after
    const tone = audio.createOscillator()
    const fade = audio.createGain()
    tone.frequency.setValueAtTime(from, now)
    tone.frequency.exponentialRampToValueAtTime(to, now + length)
    fade.gain.setValueAtTime(volume, now)
    fade.gain.exponentialRampToValueAtTime(0.001, now + length)
    if (rough) {
      tone.type = 'sawtooth'
      const wobble = audio.createOscillator()
      const depth = audio.createGain()
      wobble.frequency.value = rough
      depth.gain.value = from * 0.35
      wobble.connect(depth).connect(tone.frequency)
      wobble.start(now)
      wobble.stop(now + length)
    }
    tone.connect(fade).connect(audio.destination)
    tone.start(now)
    tone.stop(now + length)
  }

  private hiss(audio: AudioContext, { pitch, length, volume, after = 0 }: Hiss) {
    const now = audio.currentTime + after
    const source = audio.createBufferSource()
    const filter = audio.createBiquadFilter()
    const fade = audio.createGain()
    source.buffer = this.crackle
    source.loop = true
    filter.type = 'bandpass'
    filter.frequency.value = pitch
    filter.Q.value = 0.7
    fade.gain.setValueAtTime(volume, now)
    fade.gain.exponentialRampToValueAtTime(0.001, now + length)
    source.connect(filter).connect(fade).connect(audio.destination)
    source.start(now, Math.random() * 0.9)
    source.stop(now + length)
  }

  /** The paper rustles as fast as the finger moves, in table units per second. */
  rustle(step: Step, speed: number) {
    if (!this.audio || !this.filter || !this.volume) return
    const loud = clamp(speed / 900, 0, 1)
    const { pitch, volume } = RUSTLE[step]
    const now = this.audio.currentTime
    this.filter.frequency.setTargetAtTime(pitch * (1 + loud * 0.4), now, 0.03)
    this.volume.gain.setTargetAtTime(loud * volume, now, 0.03)
  }

  private start() {
    const audio = new AudioContext()
    const crackle = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
    const samples = crackle.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (Math.random() < 0.12 ? 1 : 0.25)
    const source = audio.createBufferSource()
    source.buffer = crackle
    source.loop = true
    this.filter = audio.createBiquadFilter()
    this.filter.type = 'bandpass'
    this.filter.Q.value = 0.8
    this.volume = audio.createGain()
    this.volume.gain.value = 0
    source.connect(this.filter).connect(this.volume).connect(audio.destination)
    this.air = audio.createBiquadFilter()
    this.air.type = 'bandpass'
    this.air.Q.value = 0.9
    this.airVolume = audio.createGain()
    this.airVolume.gain.value = 0
    source.connect(this.air).connect(this.airVolume).connect(audio.destination)
    this.crackle = crackle
    source.start()
    this.audio = audio
  }
}

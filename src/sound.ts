import { clamp } from './maths'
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
}

const RUSTLE: Record<Step, { pitch: number; volume: number }> = {
  paper: { pitch: 1800, volume: 0.28 },
  fill: { pitch: 4200, volume: 0.28 },
  roll: { pitch: 2600, volume: 0.28 },
  lick: { pitch: 500, volume: 0.5 },
  done: { pitch: 900, volume: 0 },
}

/** Sounds made in code. The game works the same without them. */
export class Sound {
  private audio: AudioContext | null = null
  private filter: BiquadFilterNode | null = null
  private volume: GainNode | null = null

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
    const now = audio.currentTime
    const tone = audio.createOscillator()
    const fade = audio.createGain()
    tone.frequency.setValueAtTime(from, now)
    tone.frequency.exponentialRampToValueAtTime(to, now + length)
    fade.gain.setValueAtTime(0.25, now)
    fade.gain.exponentialRampToValueAtTime(0.001, now + length)
    tone.connect(fade).connect(audio.destination)
    tone.start()
    tone.stop(now + length)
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
    source.start()
    this.audio = audio
  }
}

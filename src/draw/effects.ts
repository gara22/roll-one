import { between, clamp, noise, type Point } from '../maths'
import type { Mouth, MouthEvent } from '../mouth/mouth'
import { DOOR_WORDS, JAM_WORD, SHOT_WORDS, SOUND_WORDS, STEP_WORD, type SoundWord } from '../texts'
import type { Grade } from '../round'
import type { View } from '../view'
import { INK, type Ink } from './ink'
import type { MouthScene } from './mouthScene'

interface Moving extends Point {
  vx: number
  vy: number
  /** Seconds since it appeared. */
  age: number
}

interface Puff extends Moving {
  size: number
  life: number
  seed: number
}

interface Bit extends Moving {
  ash: boolean
  /** How far down it falls. */
  floor?: number
  angle: number
}

interface Drop extends Moving {
  size: number
}

interface Word extends Point {
  text: string
  size: number
  angle: number
  age: number
  /** How close to the sides of the screen it may come, as a part of the width. */
  edge: number
}

const MOST_PUFFS = 150

/** The loud part: smoke, ash, splashes, big words and shaking. All in screen pixels. */
export class Effects {
  /** How hard the view shakes, from 0 to 1. */
  private shake = 0
  private puffs: Puff[] = []
  private bits: Bit[] = []
  private drops: Drop[] = []
  private words: Word[] = []
  /** Seconds until the foot comes down. */
  private untilStep = Infinity

  private readonly ink: Ink
  private readonly view: View
  private readonly scene: MouthScene
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)')

  constructor(ink: Ink, view: View, scene: MouthScene) {
    this.ink = ink
    this.view = view
    this.scene = scene
  }

  /** Smoke and ash stay behind when the player goes somewhere else. */
  clear() {
    this.puffs = []
    this.bits = []
    this.drops = []
  }

  /** A big word, for `play` or by itself. */
  shout({ text, size, aside, at }: SoundWord) {
    const { width, height, closeUp: u } = this.view
    this.words.push({ text, size, x: width / 2 + aside * u, y: height * at, angle: between(-0.25, 0.25), age: 0, edge: 0.3 })
  }

  /** The player walks into something. */
  bump() {
    this.shake = 1
    this.shout(DOOR_WORDS.bump)
  }

  /** The tekerő jams. */
  jam() {
    this.shake = 1
    this.shout(JAM_WORD)
  }

  /** The player finds out how their Shot was. */
  taste(grade: Grade) {
    // Coughing has its own.
    if (grade === 'perfect' || grade === 'near') this.shout(SHOT_WORDS[grade])
  }

  /** The Shot makes the player cough. Only the worst shakes the view. */
  choke(grade: Grade) {
    if (grade === 'worst') this.shake = 1
    this.shout({ ...SHOT_WORDS[grade], aside: between(-50, 50), at: between(0.36, 0.52) })
  }

  /** The same for a Friend, at a place on the screen. */
  tasteFrom(at: Point, grade: Grade) {
    const { text } = SHOT_WORDS[grade]
    this.words.push({ text, size: grade === 'worst' ? 32 : 26, x: at.x, y: at.y, angle: between(-0.2, 0.2), age: 0, edge: 0.14 })
  }

  /** The player steps on what has just been dropped. */
  step() {
    this.untilStep = 0.55
  }

  /** Breath that shows in the cold. */
  shiver() {
    this.shout(DOOR_WORDS.cold)
    const { width, height, closeUp: u } = this.view
    const mouth = { x: width / 2, y: height - 30 * u }
    for (let i = 0; i < 6; i++) this.puff(mouth, between(-30, 30), between(-190, -110), between(10, 20), between(1, 1.7))
  }

  /** Smoke from somebody else's mouth, at a place on the screen. */
  puffFrom(at: Point) {
    for (let i = 0; i < 7; i++) this.puff(at, between(8, 40), between(-50, -20), between(9, 17), between(1.2, 2.1))
  }

  /** `floor` is where ash lands on the screen, if that is in sight. */
  play(event: MouthEvent, mouth: Mouth, floor?: number) {
    const { width, height, closeUp: u } = this.view
    const word = SOUND_WORDS[event]
    if (word) this.shout(word)
    if (event === 'cough') {
      this.shake = 1
      this.blow(16, 1.3)
    }
    if (event === 'puff') this.blow(mouth.drinking.mustLetGo ? 12 : 5, 0.8)
    if (event === 'burp') this.shake = Math.max(this.shake, 0.6)
    if (event === 'drunkHiccup') this.shake = Math.max(this.shake, 0.35)
    if (event === 'burntFingers') this.shake = 0.7
    if (event === 'putOut' && this.scene.tip) for (let i = 0; i < 6; i++) this.puff(this.scene.tip, between(-30, 30), between(-80, -40), between(6, 12), 1.4)
    if (event === 'splash')
      for (let i = 0; i < 22; i++)
        this.drops.push({ x: between(0, width), y: between(0, height * 0.8), vx: 0, vy: between(8, 40) * u, size: between(6, 20) * u, age: 0 })
    if (event === 'spit')
      for (let i = 0; i < 14; i++)
        this.bits.push({ ...this.crumb(i), vx: between(-260, 260) * u, vy: between(-620, -300) * u, ash: false, age: 0 })
    const { tip } = this.scene
    if ((event === 'ashFalls' || event === 'ashTapped') && tip)
      for (let i = 0; i < 9; i++)
        this.bits.push({ x: tip.x + between(-8, 8) * u, y: tip.y, vx: between(-40, 40) * u, vy: between(-60, 60) * u, angle: 0, ash: true, floor, age: 0 })
  }

  /** `touching` says whether a finger is on the table, which must not shake then. */
  update(mouth: Mouth, time: number, dt: number, touching: boolean) {
    const { closeUp: u, height } = this.view
    const { smoking, drinking } = mouth
    const { tip, leaks } = this.scene
    const chance = (perSecond: number) => Math.random() < dt * perSecond
    if (smoking) {
      if (tip && smoking.lit && chance(3 + smoking.glow * 5))
        this.puff({ x: tip.x, y: tip.y }, between(-10, 10), between(-75, -45), between(3.5, 7), 1.8)
      const leak = leaks[Math.floor(Math.random() * leaks.length)]
      if (leak && chance(16 * smoking.leaking)) this.puff(leak, between(-60, 60), between(-90, -40), between(8, 15), 1.3)
      if (smoking.breath > 0 && !drinking.atMouth) {
        // The fuller the lungs were, the bigger the cloud.
        let due = dt * (26 + smoking.lungs * 50)
        for (; due > 0; due--) if (Math.random() < due) this.blow(1, 0.7 + smoking.lungs * 0.6)
      }
    }

    this.untilStep -= dt
    if (this.untilStep < 0) {
      this.untilStep = Infinity
      this.shake = 0.5
      this.shout(STEP_WORD)
    }
    if (mouth.strain > 0.7) this.shake = Math.max(this.shake, (mouth.strain - 0.7) * 0.6)
    this.shake = Math.max(0, this.shake - dt * 1.6)
    const far = this.calm.matches ? 0 : this.shake * 9
    if (!touching) this.view.jolt = { x: between(-far, far), y: between(-far, far) }

    for (const list of [this.puffs, this.bits, this.drops])
      for (const thing of list) {
        thing.age += dt
        thing.x += thing.vx * dt
        thing.y += thing.vy * dt
      }
    for (const puff of this.puffs) {
      puff.x += Math.sin(time * 2 + puff.seed) * 14 * u * dt
      puff.vx *= Math.exp(-dt * 0.7)
      puff.vy = puff.vy * Math.exp(-dt * 1.1) - 9 * u * dt
    }
    for (const bit of this.bits) {
      bit.vy += 900 * u * dt * (bit.ash ? 0.4 : 1)
      bit.angle += dt * 5
    }
    for (const word of this.words) word.age += dt
    this.puffs = this.puffs.filter((puff) => puff.age < puff.life)
    this.bits = this.bits.filter((bit) => bit.age < 1.6 && bit.y < (bit.floor ?? height + 40))
    this.drops = this.drops.filter((drop) => drop.age < 4)
    this.words = this.words.filter((word) => word.age < 1.3)
  }

  /** Thin smoke that hangs behind the hands. */
  drawBehind() {
    this.clouds(false)
  }

  /** Everything right in front of the eyes. `strand` is the colour of the tobacco that gets spat out. */
  drawFront(mouth: Mouth, strand: string) {
    const { ink, view } = this
    const { ctx } = ink
    const u = view.closeUp
    for (let i = 0; i < (mouth.smoking?.crumbs ?? 0); i++) {
      const { x, y, angle } = this.crumb(i)
      ink.strand(x, y, angle, 20 * u, strand, 4 * u)
    }
    for (const { x, y, ash, angle } of this.bits)
      if (ash) ink.shape(() => ctx.arc(x, y, 3.5 * u, 0, 7), '#b5b0b8', 1.5)
      else ink.strand(x, y, angle, 20 * u, strand, 4 * u)
    this.clouds(true)
    for (const { x, y, size, age } of this.drops) {
      ctx.globalAlpha = clamp((4 - age) * 0.8, 0, 1)
      ink.shape(() => ctx.ellipse(x, y, size, size * 1.25, 0, 0, 7), '#f0a92b', 3)
      ink.shape(() => ctx.arc(x - size * 0.3, y - size * 0.4, size * 0.22, 0, 7), '#fff3c9', 0)
    }
    ctx.globalAlpha = 1
  }

  drawWords() {
    const { ink, view } = this
    const { ctx } = ink
    const u = view.closeUp
    for (const { text, size, x, y, angle, age, edge } of this.words) {
      const grow = Math.min(1, age * 9) * (1 + 0.12 * Math.sin(age * 20) * Math.exp(-age * 4))
      ink.inside({ x: clamp(x, view.width * edge, view.width * (1 - edge)), y: y - age * 26 * u }, angle, () => {
        ctx.scale(grow, grow)
        ctx.globalAlpha = Math.min(1, (1.3 - age) * 4)
        ctx.font = `${size * u}px "Titan One", system-ui, sans-serif`
        ctx.textAlign = 'center'
        ctx.lineWidth = 10 * u
        ctx.strokeStyle = INK
        ctx.strokeText(text, 0, 0)
        ctx.fillStyle = '#ffcf4a'
        ctx.fillText(text, 0, 0)
      })
    }
  }

  private puff(at: Point, vx: number, vy: number, size: number, life: number) {
    if (this.puffs.length >= MOST_PUFFS) return
    const u = this.view.closeUp
    this.puffs.push({ x: at.x, y: at.y, vx: vx * u, vy: vy * u, size: size * u, life, seed: between(0, 9), age: 0 })
  }

  /** Smoke out of the mouth, which is just below the screen. */
  private blow(count: number, speed: number) {
    const { width, height, closeUp: u } = this.view
    for (let i = 0; i < count; i++)
      this.puff(
        { x: width / 2 + between(-20, 20) * u, y: height - 10 * u },
        between(-75, 75) * speed,
        between(-420, -240) * speed,
        between(33, 69),
        between(1.6, 2.8),
      )
  }

  /** Where a strand of tobacco sticks around the mouth. */
  private crumb(index: number) {
    const { width, height, closeUp: u } = this.view
    return {
      x: width / 2 + (noise(index + 7) - 0.5) * 240 * u,
      y: height - (20 + noise(index + 40) * 130) * u,
      angle: noise(index + 80) * 6,
    }
  }

  private clouds(big: boolean) {
    const { ctx } = this.ink
    const limit = 18 * this.view.closeUp
    const puffs = this.puffs.filter((puff) => puff.size > limit === big)
    if (!puffs.length) return
    // One path per colour, so many puffs melt into one cloud with one outline.
    const layer = (colour: string, grow: number, shift: number, edge: number) => {
      ctx.fillStyle = colour
      ctx.beginPath()
      for (const { x, y, size, age, life } of puffs) {
        const radius = size * Math.min(1, 0.35 + age * 2.2) * (1 + age * 0.5) * Math.min(1, (life - age) * 1.7)
        const r = radius * grow + edge
        ctx.moveTo(x - radius * shift + r, y - radius * shift)
        ctx.arc(x - radius * shift, y - radius * shift, r, 0, 7)
      }
      ctx.fill()
    }
    layer(INK, 1, 0, 2.6)
    layer(big ? '#dcd8ea' : '#cfcbe0', 1, 0, 0)
    layer('#f7f4fb', 0.62, 0.2, 0)
  }
}

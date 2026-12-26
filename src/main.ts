import '@fontsource/titan-one/400.css'
import '@fontsource/nunito/700.css'
import './style.css'
import { VETERAN } from './character'
import { Backdrop } from './draw/backdrop'
import { drawCigarette } from './draw/cigarette'
import { drawFingers, drawThumb } from './draw/hands'
import { Ink } from './draw/ink'
import { drawAshtray, drawBeer } from './draw/props'
import { RollingScene } from './draw/rollingScene'
import { clamp, type Point } from './maths'
import { Overlay } from './overlay'
import { PLACES } from './places'
import { Pointer } from './pointer'
import { currentLesson, Teacher } from './rolling/lesson'
import { Rolling } from './rolling/rolling'
import { Sound } from './sound'
import { PLAIN_SUPPLIES } from './supplies'
import { MOVE_WORDS } from './texts'
import { MOST_SWAY, View } from './view'

/** How far above a thumb held things appear. A mouse pointer hides nothing, so it needs none. */
const TOUCH_LIFT = 38
/** Where the finished cigarette is held, in units from the middle of the picture. */
const HELD_AT: Point = { x: -122, y: -30 }

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const ink = new Ink(canvas.getContext('2d')!)
// The see-through hand is drawn on its own sheet first, so its parts do not show through each other.
const ghostCanvas = document.createElement('canvas')
const ghostInk = new Ink(ghostCanvas.getContext('2d')!)

const character = VETERAN
const supplies = PLAIN_SUPPLIES
const view = new View()
// Until there is a screen to choose on, a developer can: ?place=balcony, and ?tip=1 to look up.
const chosen = new URLSearchParams(location.search)
const place = PLACES[chosen.get('place') ?? ''] ?? PLACES.pub!
view.tip = clamp(Number(chosen.get('tip')), 0, 1) || 0
view.sway = clamp(Number(chosen.get('sway')), -MOST_SWAY, MOST_SWAY) || 0
const backdrop = new Backdrop(place)
const sound = new Sound()
const scene = new RollingScene(ink, view, character, supplies)

let rolling = new Rolling((event) => sound.play(event))
let teacher = new Teacher(true)
let time = 0
let sinceStepOne = 0
let held: Point = { ...HELD_AT }
let waving = false
/** How hard the finished cigarette swings. */
let swing = 0

const wantsTouch = window.matchMedia('(pointer: coarse)').matches
rolling.lift = wantsTouch ? TOUCH_LIFT : 0

const overlay = new Overlay(character, () => rolling.startRolling(), rollAnother)

function rollAnother() {
  const { lift } = rolling
  rolling = new Rolling((event) => sound.play(event))
  rolling.lift = lift
  teacher = new Teacher(false)
  sinceStepOne = 0
  held = { ...HELD_AT }
  swing = 3
}

let last: Point = { x: 0, y: 0 }
const pointer = new Pointer(canvas, {
  press(at, touch) {
    sound.unlock()
    last = { ...at }
    rolling.lift = touch ? TOUCH_LIFT : 0
    if (rolling.step === 'done') waving = true
    else rolling.press(view.toTable(at.x, at.y))
  },
  release() {
    sound.unlock()
    followFinger(0.001, 0.001)
    waving = false
    rolling.release()
  },
})

/** Applies what the finger did since the last call. Returns how far it went, in table units. */
function followFinger(dt: number, elapsed: number) {
  const { at } = pointer
  const dx = at.x - last.x
  const dy = at.y - last.y
  last = { ...at }
  if (waving) {
    held.x = clamp(held.x + dx / view.unit, -170, 40)
    held.y = clamp(held.y + dy / view.unit, -130, 90)
    swing = Math.min(4, swing + (Math.hypot(dx, dy) / view.unit) * 0.03)
  }
  if (!rolling.grip) return 0
  const from = rolling.finger
  const to = view.toTable(at.x, at.y)
  const travelled = Math.hypot(to.x - from.x, to.y - from.y)
  rolling.drag(to, dt, elapsed)
  return travelled
}

function drawFinished() {
  const { cigarette } = rolling
  if (!cigarette) return
  const scale = view.unit
  const at = { x: view.centre.x + held.x * scale, y: view.centre.y + held.y * scale }
  const tip = { x: at.x + 14 * scale, y: at.y + 4 * scale }
  const hand = { side: -1 as const, tip, size: 105 * scale, floor: view.height }
  drawFingers(ink, character.hands, hand, 'grip')
  drawCigarette(ink, cigarette, { at, scale, angle: -0.14, swing: Math.sin(time * 13) * swing }, supplies, time)
  drawThumb(ink, character.hands, hand)
}

function drawGhost() {
  const lesson = teacher.showing(rolling)
  overlay.shout(lesson && MOVE_WORDS[lesson])
  if (!lesson) return
  const { width, height } = ghostCanvas
  ghostInk.ctx.save()
  ghostInk.ctx.setTransform(1, 0, 0, 1, 0, 0)
  ghostInk.ctx.clearRect(0, 0, width, height)
  ghostInk.ctx.restore()
  ghostInk.begin(view.unit, time)
  ink.ctx.globalAlpha = scene.drawGhost(ghostInk, rolling, lesson, teacher.idle)
  ink.ctx.drawImage(ghostCanvas, 0, 0, view.width, view.height)
  ink.ctx.globalAlpha = 1
}

let before = performance.now()
function frame(now: number) {
  // Speeds need the real time; everything else must not jump after a hiccup.
  const elapsed = Math.max(0.001, (now - before) / 1000)
  const dt = Math.min(0.05, elapsed)
  before = now
  time += dt

  const stepBefore = rolling.step
  const travelled = followFinger(dt, elapsed)
  sound.rustle(stepBefore, travelled / elapsed)
  rolling.tick(dt)
  teacher.update(rolling, travelled, dt)
  if (stepBefore !== 'done' && rolling.step === 'done') swing = 3
  swing *= Math.exp(-dt * 1.9)
  if (rolling.step !== 'paper') sinceStepOne += dt
  if (!rolling.grip) view.follow(rolling.step, dt)

  const lesson = currentLesson(rolling)
  overlay.say(character.lines[lesson ?? 'done'])
  overlay.buttons(rolling.canRoll, teacher.idle > 3, rolling.step === 'done')

  ink.begin(view.unit, time)
  backdrop.draw(ink.ctx, view)
  drawAshtray(ink, view, place.ashtray)
  drawBeer(ink, view, place.beer)
  scene.draw(rolling, time, Math.min(1, sinceStepOne / 0.4))
  drawFinished()
  drawGhost()
  requestAnimationFrame(frame)
}

/** Matches the canvas to its size on screen and the screen's sharpness. */
function fit() {
  const { clientWidth: width, clientHeight: height } = canvas
  // More than twice as sharp costs a phone a lot and shows nothing.
  const ratio = Math.min(2, window.devicePixelRatio)
  for (const { ctx } of [ink, ghostInk]) {
    ctx.canvas.width = Math.round(width * ratio)
    ctx.canvas.height = Math.round(height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }
  view.resize(width, height)
  backdrop.refit(ratio)
  // The table just moved under the finger, which must not count as a movement.
  waving = false
  rolling.release()
}

window.addEventListener('resize', fit)
fit()
requestAnimationFrame(frame)

import '@fontsource/titan-one/400.css'
import '@fontsource/nunito/700.css'
import './style.css'
import { BagScreen } from './bag'
import { type Character, VETERAN } from './character'
import { Choice } from './choice'
import { Daze } from './daze'
import { Backdrop } from './draw/backdrop'
import { drawBeer, drawEmpties } from './draw/beers'
import { Effects } from './draw/effects'
import { drawHaze } from './draw/haze'
import { drawHoldIcon } from './draw/holdIcons'
import { Ink } from './draw/ink'
import { MouthScene } from './draw/mouthScene'
import { drawAshtray } from './draw/props'
import { RollingScene } from './draw/rollingScene'
import { type Hold, Holds } from './holds'
import { clamp, type Point } from './maths'
import { Mouth } from './mouth/mouth'
import { Overlay } from './overlay'
import { PLACES } from './places'
import type { Place } from './places/place'
import { Pointer } from './pointer'
import { currentLesson, Teacher } from './rolling/lesson'
import { Rolling } from './rolling/rolling'
import { slur } from './slur'
import { Sound } from './sound'
import type { Supplies } from './supplies'
import { MOVE_WORDS } from './texts'
import { giveVerdict, type Verdict } from './verdict/verdict'
import { MOST_SWAY, View } from './view'

/** How far above a thumb held things appear. A mouse pointer hides nothing, so it needs none. */
const TOUCH_LIFT = 38
/** Where the finished cigarette is held, in units from the middle of the picture. */
const HELD_AT: Point = { x: -122, y: -30 }
/** Seconds of doing nothing after which the Character explains smoking and drinking again. */
const FORGOTTEN = 7
/** Seconds to look at the finished cigarette before the title is stamped, and before the comment on it. */
const STAMP_AFTER = 0.7
const COMMENT_AFTER = 1.5
/** Seconds the Character talks about a new beer. */
const ROUND_LINE = 4
/** With a full Craving, the Character begs this often and this long, in seconds. */
const BEGGING = { every: 11, for: 4.5 }

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const ink = new Ink(canvas.getContext('2d')!)
// The see-through hand is drawn on its own sheet first, so its parts do not show through each other.
const ghostCanvas = document.createElement('canvas')
const ghostInk = new Ink(ghostCanvas.getContext('2d')!)

const view = new View()
// For whoever draws a Place: ?tip=1 looks up, ?sway=40 leans aside.
const look = new URLSearchParams(location.search)
const lookUp = clamp(Number(look.get('tip')), 0, 1) || 0
const lean = clamp(Number(look.get('sway')), -MOST_SWAY, MOST_SWAY) || 0
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const backdrop = new Backdrop()
const sound = new Sound()

/** Sits the Character down in the Place, sober and with a full beer. All of this is made anew for each choice. */
function sitDown(place: Place, character: Character) {
  const mouthScene = new MouthScene(ink, view, character)
  const effects = new Effects(ink, view, mouthScene)
  const mouth: Mouth = new Mouth((event) => {
    sound.playMouth(event)
    effects.play(event, mouth)
    if (event === 'beerCame') sinceRound = 0
  })
  return { place, character, mouthScene, effects, mouth, daze: new Daze(lean) }
}

/** Seconds since a new beer was put on the table. */
let sinceRound = Infinity
/** Seconds since the Craving became full. */
let begging = 0
// Out of sight behind the choices until the player has made them.
let table = sitDown(PLACES.pub!, VETERAN)
let supplies: Supplies = { paper: VETERAN.bag.papers[0]!, filter: null, tobacco: VETERAN.bag.tobaccos[0]! }
let scene = new RollingScene(ink, view, VETERAN, supplies)
let rolling = new Rolling(false, (event) => sound.play(event))
let teacher = new Teacher(true)
/** The holds the player has found out about. */
const tried = new Set<Hold>()
let sinceHold = 0
let hasRolled = false
let time = 0
let sinceStepOne = 0
let held: Point = { ...HELD_AT }
let waving = false
/** The judgement on the finished cigarette, from the moment it is finished until the next one is begun. */
let verdict: Verdict | null = null
/** How long it has been on show, in seconds. */
let judging = 0
/** How hard the finished cigarette swings. */
let swing = 0

const wantsTouch = window.matchMedia('(pointer: coarse)').matches
rolling.lift = wantsTouch ? TOUCH_LIFT : 0

const overlay = new Overlay({ start: () => rolling.startRolling(), light: lightUp, again: openBag, leave: chooseAgain, more: orderBeer })
const choice = new Choice(() => sound.choose(), begin)
const bag = new BagScreen(() => sound.choose())

/** What the player is doing. The Verdict is given while `finished`, before anything can be lit. */
function phase(): 'choosing' | 'packing' | 'rolling' | 'finished' | 'smoking' | 'over' {
  if (choice.open) return 'choosing'
  if (bag.open) return 'packing'
  const { mouth } = table
  if (mouth.smoking) return mouth.smoking.over === null ? 'smoking' : 'over'
  return rolling.cigarette ? 'finished' : 'rolling'
}

/** Whether the whole Verdict has been given. Only then can the player light up or go on. */
const hasVerdict = () => judging > COMMENT_AFTER

/**
 * The one spot where a cigarette gets lit. TODO (#23): smoking is not permitted in every Place, so
 * where `place.permitsSmoking` is false this must become the barman's warning, and lighting up must
 * move Outside. Until there is an Outside, the player may smoke anywhere.
 */
function lightUp() {
  if (phase() !== 'finished' || !hasVerdict()) return
  waving = false
  sinceHold = 0
  table.mouth.lightUp(rolling.cigarette!)
}

/** "Még egyet!" TODO (#23): only inside. */
function orderBeer() {
  sinceHold = 0
  table.mouth.drinking.order()
}

/** Back to the first choice. */
function chooseAgain() {
  holds.releaseAll()
  sound.hush()
  overlay.speakAs(null)
  choice.start()
}

/** The choices are made, and the Bag opens for the first cigarette there. */
function begin(place: Place, character: Character) {
  table = sitDown(place, character)
  sinceRound = Infinity
  begging = 0
  backdrop.show(place)
  openBag()
}

/** Before each cigarette the player picks what it is rolled from. */
function openBag() {
  holds.releaseAll()
  sound.hush()
  overlay.speakAs(null)
  bag.start(table.character, rollFrom)
}

function rollFrom(picked: Supplies) {
  supplies = picked
  scene = new RollingScene(ink, view, table.character, supplies)
  overlay.speakAs(table.character.name)
  const { lift } = rolling
  // The first cigarette ever is the one to learn on.
  teacher = new Teacher(!hasRolled)
  rolling = new Rolling(supplies.filter !== null, (event) => sound.play(event))
  rolling.lift = lift
  table.mouth.putOut()
  holds.releaseAll()
  sinceStepOne = 0
  verdict = null
  judging = 0
  held = { ...HELD_AT }
  swing = 3
}

let last: Point = { x: 0, y: 0 }
const pointer = new Pointer(canvas, {
  press(at, touch) {
    sound.unlock()
    const now = phase()
    // From here on fingers hold: see `holds`.
    if (now === 'smoking' || now === 'over') return false
    if (now === 'finished' && touch && at.x >= view.width / 2) return false
    last = { ...at }
    rolling.lift = touch ? TOUCH_LIFT : 0
    if (now === 'finished') waving = true
    else rolling.press(view.toTable(at.x, at.y))
    return true
  },
  release() {
    sound.unlock()
    followFinger(0.001, 0.001)
    waving = false
    rolling.release()
  },
})

const holds = new Holds(canvas, (hold, by) => {
  sound.unlock()
  const now = phase()
  // Beer goes with everything but Rolling, when touching the screen means handling paper.
  if (hold === 'drink') return now !== 'rolling' && now !== 'choosing' && now !== 'packing'
  // Before it is lit, a finger or the mouse waves the cigarette about.
  if (now === 'finished' && by === 'key') lightUp()
  return phase() === 'smoking'
})
window.addEventListener('pointerup', () => sound.unlock())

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

/** The faint signs on the halves of the screen that can be held now. */
function drawHoldIcons(smokes: boolean, drinks: boolean) {
  const now = phase()
  const { smoking, drinking } = table.mouth
  if (now === 'smoking' && (!smokes || smoking!.mustLetGo)) drawHoldIcon(ink, view, 'smoke', smokes)
  if (now !== 'rolling' && (!drinks || drinking.mustLetGo)) drawHoldIcon(ink, view, 'drink', drinks)
}

/** Nobody talks or offers anything while there is a glass or a cigarette in front of your face. */
const isBusy = () => table.mouth.drinking.raised > 0.3 || (table.mouth.smoking?.raised ?? 0) > 0.3

/** Looks at the finished cigarette for a moment, then stamps it. Waits while the player drinks. */
function tickVerdict(dt: number) {
  if (phase() !== 'finished' || isBusy()) return
  verdict ??= giveVerdict(rolling.cigarette!, table.character, supplies, table.mouth.body.step)
  const before = judging
  judging += dt
  if (before >= STAMP_AFTER || judging < STAMP_AFTER) return
  sound.stamp()
  swing = Math.max(swing, 2)
}

/** What the Character has to say about a new beer or the lack of a cigarette, or null. */
function smallTalk() {
  const { mouth, character } = table
  const { step } = mouth.body
  const { rounds, begging: pleas } = character
  if (sinceRound < ROUND_LINE) {
    const round = mouth.drinking.beers - 1
    // The last two go on forever, in turns.
    const last = rounds.length - 2
    return slur(rounds[round < last ? round : last + ((round - last) % 2)]!, step)
  }
  if (!mouth.body.desperate || begging % BEGGING.every > BEGGING.for) return null
  return slur(pleas[Math.floor(begging / BEGGING.every) % pleas.length]!, step)
}

function updateOverlay() {
  const now = phase()
  const busy = isBusy()
  const { mouth } = table
  const { lines } = table.character
  const lesson = currentLesson(rolling)
  if (lesson) overlay.say(smallTalk() ?? lines[lesson])
  else if (now === 'finished') overlay.say(verdict && verdict.comment, busy || !hasVerdict())
  else if (busy) overlay.say(null)
  else if (now === 'over') overlay.say(smallTalk() ?? lines.over)
  else overlay.say(smallTalk() ?? (tried.size < 2 || sinceHold > FORGOTTEN ? lines[wantsTouch ? 'smokeByTouch' : 'smokeByKeys'] : null))
  overlay.showCraving(mouth.body.craving, time, calm.matches)
  overlay.stampTitle(now === 'finished' && judging >= STAMP_AFTER ? verdict!.title : null, busy)
  const { x, y, scale } = view.at(table.place.beer.x, table.place.beer.y)
  const offers = now === 'finished' ? hasVerdict() : now !== 'rolling'
  // Under the glass, or next to it on a wide screen, where the cigarette is held right below.
  const near = view.width > view.height ? { x: x + 150 * scale, y: y - 60 * scale } : { x, y: y + 12 * scale }
  overlay.offerBeer(offers && !busy && mouth.drinking.canOrder ? near : null)
  overlay.buttons({
    start: rolling.canRoll,
    nudge: teacher.idle > 3,
    light: now === 'finished' && !busy && hasVerdict(),
    again: !busy && ((now === 'finished' && hasVerdict()) || (now === 'over' && mouth.smoking!.over! > 1)),
  })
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
  requestAnimationFrame(frame)
  if (choice.open) return choice.draw(time)
  if (bag.open) {
    // Beer wears off and the Craving grows while the player chooses, too.
    table.mouth.body.tick(dt)
    return bag.draw(time)
  }
  const { place, mouthScene, effects, mouth, daze } = table

  const stepBefore = rolling.step
  const travelled = followFinger(dt, elapsed)
  sound.rustle(stepBefore, travelled / elapsed)
  rolling.tick(dt)
  teacher.update(rolling, travelled, dt)

  const smokes = holds.has('smoke')
  const drinks = holds.has('drink')
  mouth.tick(dt, smokes, drinks)
  sound.breathe(mouth.smoking?.inhaling ?? 0, mouth.smoking?.lungs ?? 0)
  sinceRound += dt
  begging = mouth.body.desperate ? begging + dt : 0
  // The finger is already followed, so what moves the view from here on cannot move the finger.
  const touching = rolling.grip !== null
  effects.update(mouth, time, dt, touching)
  daze.update(mouth.body, view, dt, rolling.step !== 'done', touching)
  view.tip = Math.max(lookUp, mouth.tip)
  if ((mouth.smoking?.raised ?? 0) === 1) tried.add('smoke')
  if (mouth.drinking.raised === 1) tried.add('drink')
  sinceHold = smokes || drinks ? 0 : sinceHold + dt

  if (stepBefore !== 'done' && rolling.step === 'done') {
    hasRolled = true
    swing = 3
  }
  swing *= Math.exp(-dt * 1.9)
  tickVerdict(dt)
  if (rolling.step !== 'paper') sinceStepOne += dt
  if (!rolling.grip) view.follow(rolling.step, dt)

  updateOverlay()

  ink.begin(view.unit, time)
  backdrop.draw(ink.ctx, view, daze)
  drawEmpties(ink, view, mouth.drinking)
  drawAshtray(ink, view, place.ashtray)
  drawBeer(ink, view, mouth.drinking, place)
  drawHaze(ink.ctx, view, daze)
  scene.draw(rolling, time, Math.min(1, sinceStepOne / 0.4))
  effects.drawBehind()
  mouthScene.drawGlass(mouth, place.beer, time)
  if (rolling.cigarette) mouthScene.drawFreeHand(mouth, time, dt, calm.matches)
  if (rolling.cigarette) mouthScene.drawCigarette(mouth, rolling.cigarette, supplies, held, Math.sin(time * 13) * swing, time, dt)
  drawGhost()
  effects.drawFront(mouth, supplies.tobacco.strands[0]!)
  mouthScene.drawFace(mouth)
  drawHoldIcons(smokes, drinks)
  effects.drawWords()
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
chooseAgain()
requestAnimationFrame(frame)

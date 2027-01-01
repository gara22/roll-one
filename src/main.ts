import '@fontsource/caveat/700.css'
import '@fontsource/titan-one/400.css'
import '@fontsource/nunito/700.css'
import './style.css'
import { Leavings } from './ashtray'
import { BagScreen } from './bag'
import { Camera } from './camera'
import { type Character, CHARACTERS, type Taste } from './character'
import { Chatter } from './chatter'
import { Choice } from './choice'
import { SLICES } from './cigarette'
import { Daze } from './daze'
import { Doorway, type DoorwayEvent } from './doorway'
import { Backdrop, spotOn } from './draw/backdrop'
import { beerPlace, drawBeer, drawBeerOutside, drawEmpties, drawService } from './draw/beers'
import { drawDoor } from './draw/door'
import { Effects } from './draw/effects'
import { FriendScene } from './draw/friends'
import { drawGoggles } from './draw/goggles'
import { drawHaze } from './draw/haze'
import { drawHeadlights } from './draw/headlights'
import { drawHoldIcon } from './draw/holdIcons'
import { Ink } from './draw/ink'
import { MachineScene } from './draw/machineScene'
import { MouthScene } from './draw/mouthScene'
import { PourerScene, together } from './draw/pourer'
import { drawAshtray, drawHeaps } from './draw/props'
import { drawHeldShot, drawShotGlass, drawTiming, servingShots, shotSpot } from './draw/shots'
import { RollingScene } from './draw/rollingScene'
import { type Friend, invite } from './friends'
import { type Hold, Holds } from './holds'
import { between, clamp, type Point } from './maths'
import { Mouth, type MouthEvent } from './mouth/mouth'
import { Pourer, type PourerEvent, TRICKY } from './pourer'
import { type Grade, luck, type RoundEvent, Rounds, SAYING, STRENGTH, TASTING } from './round'
import { Outdoors, type OutsideEvent } from './outside'
import { Overlay } from './overlay'
import { PLACES } from './places'
import type { Place, Sight, Surprise } from './places/place'
import { Pointer } from './pointer'
import { faceOf } from './portraits'
import { currentLesson, Teacher } from './rolling/lesson'
import { MachineRolling } from './rolling/machine'
import { Rolling, type RollingEvent } from './rolling/rolling'
import { Sender } from './sender'
import { slur } from './slur'
import { Sound } from './sound'
import type { Supplies } from './supplies'
import { MOVE_WORDS, TEXTS, TURN_WORD } from './texts'
import { PartyTrick } from './trick'
import { giveVerdict, type Verdict } from './verdict/verdict'
import { HOME_EDGE, MOST_SWAY, View } from './view'

/** How far above a thumb held things appear. A mouse pointer hides nothing, so it needs none. */
const TOUCH_LIFT = 38
/** Where the finished cigarette is held, in units from the middle of the picture. */
const HELD_AT: Point = { x: -116, y: -26 }
/** Seconds of doing nothing after which the Character explains smoking and drinking again. */
const FORGOTTEN = 7
/** Seconds to look at the finished cigarette before the title is stamped, and before the comment on it. */
const STAMP_AFTER = 0.7
const COMMENT_AFTER = 1.5
/** Seconds the Character talks about a new beer. */
const BEER_LINE = 4
/** With a full Craving, the Character begs this often and this long, in seconds. */
const BEGGING = { every: 11, for: 4.5 }
/** Seconds the Character talks about something Outside. */
const OUTSIDE_LINE = 5
/** Seconds that a warning about lighting up stays, and before which another try does not count. */
const WARNING = { for: 3.6, again: 1 }
/** Seconds that the way out is pointed at after a warning. */
const NUDGING = 8
/** Seconds that somebody talks about what has changed at the table, and in which a stranger is gone. */
const SURPRISE_LINE = 4
const LEAVING = 1.7
/** How often something has changed there. The first time it always has. */
const SURPRISING = 0.5
/** Seconds that the hand with a Shot takes to come up, and how far the head goes back to drink it, from 0 to 1. */
const SHOT_RAISING = 0.35
const SHOT_TIP = 0.3
/** The same for looking up at a Pourer. */
const POURER_TIP = { phone: 0.3, wide: 0.4 }
/** Seconds in which somebody is embarrassed by a Pourer, before that one answers to a no. */
const EMBARRASSED = 2
/** Pixels between the far edge of the table and the stamp on a phone. */
const STAMP_BELOW = 14
/** Seconds that a line of the Character which stays up has to itself, before a Friend may take its place for a moment. */
const STANDING = 5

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
const camera = new Camera()

/** Sits the Character down in the Place, sober and with a full beer. All of this is made anew for each choice. */
function sitDown(place: Place, character: Character) {
  const mouthScene = new MouthScene(ink, view, character)
  const effects = new Effects(ink, view, mouthScene)
  const friends = invite(character, place.host, (friend) => {
    const head = friendScene.headOf(friend)
    if (head && phase() !== 'passing') effects.puffFrom(head.mouth)
  })
  const rounds = new Rounds(friends.length, onRound)
  const friendScene = new FriendScene(view, friends, rounds, place.shot)
  const pourer = place.pourer ? new Pourer(onPourer) : null
  const trick = new PartyTrick(character.trick ?? null)
  const mouth: Mouth = new Mouth((event) => {
    sound.playNoise(event)
    effects.play(event, mouth, leaveBehind(event))
    if (event === 'beerCame') {
      remark = { line: beerLine(mouth.drinking.beers), left: BEER_LINE }
      trick.toast(mouth.drinking.beers)
    }
    if (event === 'empty' && table.outdoors) remark = { line: character.outside.cupEmpty, left: OUTSIDE_LINE }
  })
  return {
    place,
    character,
    mouthScene,
    effects,
    mouth,
    trick,
    rounds,
    /** Who brings Rounds without being asked, and how they are drawn. */
    pourer,
    pourerScene: pourer && new PourerScene(view, pourer, place.pourerPictures),
    /** How many of them the player has drunk. */
    shots: 0,
    /** Who came along, how they are drawn, and what they say. */
    friends,
    friendScene,
    chatter: new Chatter(friends),
    leavings: new Leavings(),
    daze: new Daze(lean),
    /** What goes on around the player while Outside, or null while at the table. */
    outdoors: null as Outdoors | null,
    /** How often the player has been Outside, and has been told not to light up at the table. */
    outings: 0,
    warnings: 0,
    /** What has changed at the table while the player was out. */
    surprise: null as Surprise | null,
  }
}

/** Something the Character says once, and for how many more seconds. */
let remark = { line: '', left: 0 }
/** Seconds since the player was told not to light up, and since they came back to the table. */
let sinceWarning = Infinity
let sinceBack = Infinity
/** The way between the table and Outside, while the player is on it. */
let doorway: Doorway | null = null
/** The finger, mouse button or key that went down on the way. Letting go of it skips the rest. */
let tap: string | number | null = null
/** Seconds since the Craving became full. */
let begging = 0
/** The last line of the Character that stays up, and for how many seconds it has. What they say in between does not count. */
let talk = { line: '', since: 0 }
// Out of sight behind the choices until the player has made them.
const anyone = Object.values(CHARACTERS)[0]!
let table = sitDown(Object.values(PLACES)[0]!, anyone)
let supplies: Supplies = { paper: anyone.bag.papers[0]!, filter: null, tobacco: anyone.bag.tobaccos[0]!, tekero: null }
let scene: RollingScene = new RollingScene(ink, view, anyone, supplies)
let rolling: Rolling = nothingRolled()
let teacher = new Teacher(true)
/** The holds the player has found out about. */
const tried = new Set<Hold>()
let sinceHold = 0
let hasRolled = false
let hasDrunkShot = false
/** How far the player's Shot is up, from 0 to 1. */
let shotRaised = 0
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

const overlay = new Overlay({ start: () => rolling.startRolling(), light: lightUp, send: sendPicture, out: goThroughDoor, putOut: () => table.mouth.smoking?.putOut(), back: goThroughDoor, again: openBag, leave: chooseAgain, more: orderBeer, shots: orderShots, accept: () => table.pourer?.accept(), refuse: answerNo })
const sender = new Sender(wantsTouch)
const choice = new Choice(() => sound.choose(), begin)
const bag = new BagScreen(() => sound.choose())

/** Stands in for a cigarette until the first one is begun: no step is left, and nothing came of it. */
function nothingRolled() {
  const nothing = new Rolling(false, () => {})
  nothing.step = 'done'
  return nothing
}

/**
 * What the player is doing. They are `sitting` from their arrival until they roll their first cigarette
 * there. The Verdict is given while `finished`, before anything can be lit.
 */
function phase(): 'choosing' | 'packing' | 'passing' | 'sitting' | 'rolling' | 'finished' | 'smoking' | 'over' {
  if (choice.open) return 'choosing'
  if (bag.open) return 'packing'
  if (doorway) return 'passing'
  const { mouth } = table
  if (mouth.smoking) return mouth.smoking.over === null ? 'smoking' : 'over'
  if (rolling.cigarette) return 'finished'
  return rolling.step === 'done' ? 'sitting' : 'rolling'
}

/** Whether the whole Verdict has been given. Only then can the player light up or go on. */
const hasVerdict = () => judging > COMMENT_AFTER

/** Whether the player may smoke where they are now. */
const maySmoke = () => table.place.permitsSmoking || table.outdoors !== null

/** Whether the beer is where the player is. */
const hasBeer = () => !table.outdoors || table.place.outside!.beer !== null

/** Lights a finished cigarette, or gets the player told off where that is not allowed. */
function lightUp() {
  if (phase() !== 'finished' || !hasVerdict()) return
  if (!maySmoke()) return tryInVain()
  waving = false
  sinceHold = 0
  table.trick.lower()
  table.mouth.lightUp(rolling.cigarette!)
}

/** "Elküldöm" */
async function sendPicture() {
  const { file } = camera
  // Straight from the tap, as browsers want it.
  if (file) return sender.send(file)
  const judged = verdict
  const late = await camera.ready
  // Whoever has gone on in the meantime does not want it any more.
  if (late && judged === verdict && phase() === 'finished') return sender.send(late, true)
}

/** Trying to light up at a table where that is not allowed. Nothing comes of it. */
function tryInVain() {
  if (sinceWarning < WARNING.again) return
  sinceWarning = 0
  table.warnings++
  table.chatter.react('toldOff')
  table.trick.lower()
  table.mouthScene.tryInVain()
  sound.playNoise('strike')
}

/** Out of the Place or back in. Everything the player has with them stays as it is. */
function goThroughDoor() {
  const now = phase()
  if (!table.place.outside || (now !== 'sitting' && now !== 'finished' && now !== 'smoking' && now !== 'over')) return
  holds.releaseAll()
  waving = false
  sound.hush()
  overlay.speakAs(null)
  table.chatter.stop()
  clearShots()
  // A beer that is on its way is there by the time the door opens.
  table.mouth.drinking.finishServing()
  table.trick.stop()
  tap = null
  doorway = new Doorway(!table.outdoors, table.mouth.body.step, onDoorway)
}

function onDoorway(event: DoorwayEvent) {
  if (event !== 'shut') sound.playNoise(event)
  // What changed at the table can be seen from now on.
  if (event === 'open') sinceBack = 0
  if (event === 'bump') table.effects.bump()
  if (event !== 'shut') return
  if (doorway!.leadsOut) arriveOutside()
  else arriveInside()
  table.effects.clear()
  sinceWarning = Infinity
}

/** The scene changes behind the door. */
function arriveOutside() {
  const { mouth, character } = table
  const outside = table.place.outside!
  // With several Friends there is no room for anybody else.
  table.outdoors = new Outdoors(table.friends.length > 1 ? { ...outside, company: null } : outside, onOutside)
  table.surprise = null
  backdrop.show(outside)
  sound.playNoise('outside')
  const { emptyHanded, plasticCup } = character.outside
  const isEmptyHanded = mouth.smoking ? mouth.smoking.over !== null : !rolling.cigarette
  const line = isEmptyHanded ? emptyHanded : outside.beer === 'plastic cup' && table.outings === 0 ? plasticCup : ''
  remark = { line, left: line ? OUTSIDE_LINE : 0 }
  table.outings++
}

function arriveInside() {
  const { smoking } = table.mouth
  if (smoking?.over === null && !table.place.permitsSmoking) smoking.keep()
  table.outdoors = null
  backdrop.show(table.place)
  sound.playNoise('inside')
  remark = { line: '', left: 0 }
  sinceBack = 0
  const { surprises } = table.place.outside!
  const turn = table.outings - 1
  const surprise = turn === 0 || Math.random() < SURPRISING ? surprises[turn % surprises.length] : undefined
  // Whoever leaves only to be seen leaving is left out for people who asked for less motion.
  table.surprise = surprise && !(surprise.leaves && calm.matches) ? surprise : null
}

function onOutside(event: OutsideEvent) {
  if (event === 'vehicle') sound.playNoise('vehicle')
  else table.effects.puffFrom(companyMouth())
}

/** Where whoever else smokes Outside has their mouth, on the screen. */
function companyMouth() {
  const { x, y, layer, tall } = table.place.outside!.company!
  return spotOn(view, { layer, x: x + 14, y: y - tall })
}

/** What falls off a cigarette stays at the table. Returns the height on the screen where it lands, if it lands in sight. */
function leaveBehind(event: MouthEvent): number | undefined {
  const { leavings, outdoors, place, mouth, mouthScene, effects } = table
  if (event !== 'ashFalls' && event !== 'ashTapped' && event !== 'putOut') return
  const { ash, left } = mouth.smoking!
  if (outdoors) {
    if (event === 'putOut' && !doorway) effects.step()
    return
  }
  if (event === 'ashFalls') {
    const tip = mouthScene.tip ?? view.centre
    const spot = leavings.spill(ash, view.toTable(tip.x + between(-40, 40) * view.closeUp, tip.y + between(10, 60) * view.closeUp))
    return view.at(spot.x, spot.y).y
  }
  leavings.ash += ash
  if (event === 'putOut') {
    const isFiltered = rolling.cigarette!.filter !== null
    leavings.addStub({ left: left / SLICES, paper: supplies.paper.rolled, filter: isFiltered && supplies.filter ? supplies.filter.body : null })
  }
  return view.at(place.ashtray.x, place.ashtray.y).y
}

/** "Még egyet!" */
function orderBeer() {
  if (table.outdoors) return
  sinceHold = 0
  table.mouth.drinking.order()
}

/** "Egy kör felest!" */
function orderShots() {
  if (table.pourer || !mayHaveShots() || isBusy()) return
  handsFree()
  table.rounds.order()
}

/** Whatever the player is doing with their hands stops, and nobody says anything else. */
function handsFree() {
  holds.releaseAll()
  waving = false
  sinceHold = 0
  remark.left = 0
  table.trick.lower()
  table.chatter.stop()
}

/** The other button under an offer, which is no answer at all once there is no saying no. */
function answerNo() {
  const { pourer } = table
  if (pourer?.canRefuse) pourer.refuse()
  else pourer?.accept()
}

function onPourer(event: PourerEvent) {
  if (event === 'offers') {
    handsFree()
    sound.playNoise('bump')
    return
  }
  // The Friends drink either way.
  table.rounds.order(event === 'accepted')
  if (event === 'accepted') sound.playNoise('pleased')
}

/** What a Pourer says now, or null. Whoever is embarrassed by them goes first. */
function pourerTalk() {
  const { pourer, place } = table
  if (!pourer?.state || !place.pourer) return null
  const { name, offers, accepted, refused } = place.pourer
  const turn = pourer.visits - 1
  const lines = pourer.state === 'offering' ? offers[pourer.insistence]! : pourer.state === 'accepted' ? accepted : refused
  if (pourer.state === 'refused' && embarrassed() && pourer.since < EMBARRASSED) return null
  return { name, line: lines[turn % lines.length]! }
}

/** The Friend who is embarrassed by the Pourer, or null. */
function embarrassed() {
  const id = table.place.pourer?.embarrasses?.id
  return table.friends.find(({ character }) => character.id === id) ?? null
}

/** What that Friend says right after a no, or null. */
function embarrassedTalk() {
  const { pourer, place, friendScene } = table
  const friend = pourer?.state === 'refused' && pourer.since < EMBARRASSED ? embarrassed() : null
  const head = friend && friendScene.headOf(friend)
  return head && { name: friend.character.name, line: slur(place.pourer!.embarrasses!.asFriend, friend.body.step), head }
}

/** Whether the player is at the table with their hands free for a Shot, and nobody else is bringing anything. */
function mayHaveShots() {
  const now = phase()
  const { rounds, outdoors, mouth } = table
  if (outdoors || !rounds.canOrder || mouth.drinking.serving !== null || mouth.smoking?.task === 'putOut') return false
  return now === 'finished' ? hasVerdict() : now === 'sitting' || now === 'smoking' || now === 'over'
}

const TASTES: Record<Grade, Taste> = { perfect: 'liked', near: 'complained', far: 'complained', worst: 'coughed' }

function onRound(event: RoundEvent, index?: number) {
  const { rounds, mouth, character, effects, friends, friendScene, chatter } = table
  if (event === 'came') sound.playNoise('shots')
  if (event === 'down') {
    sound.playNoise('gulp')
    for (const { body } of friends) body.drink(STRENGTH)
    if (!rounds.joined) return
    table.shots++
    hasDrunkShot = true
    mouth.body.drink(STRENGTH)
  }
  if (event === 'taste') {
    const grade = rounds.grade!
    effects.taste(grade)
    if (grade === 'perfect') sound.playNoise('pleased')
    if (grade === 'near') sound.playNoise('shudder')
    const lines = character.shots[TASTES[grade]]
    remark = { line: lines[table.shots % lines.length]!, left: TASTING }
  }
  if (event === 'cough') {
    effects.choke(rounds.grade!)
    sound.playNoise('cough')
    if (rounds.grade === 'worst') mouth.smoking?.shakeOff()
  }
  const friend = index === undefined ? null : friends[index]!
  if (friend && event === 'friendTastes') {
    friend.taste = luck(friend.body.alcohol, Math.random())
    const head = friendScene.headOf(friend)
    if (head) effects.tasteFrom({ x: head.mouth.x, y: head.mouth.y + head.half * 0.95 }, friend.taste)
  }
  if (friend && event === 'friendSpeaks') {
    // Everybody is done with their face once they have said something.
    forgetTastes(friends.slice(0, index))
    if (friend.taste && !isBusy()) chatter.comment(friend, TASTES[friend.taste], SAYING)
  }
  if (event === 'over') forgetTastes(friends)
}

/** They are done making a face about their Shot. */
function forgetTastes(friends: Friend[]) {
  for (const friend of friends) friend.taste = null
}

/** The Shots are cleared away, because the player gets up or needs the table. */
function clearShots() {
  table.rounds.clear()
  table.pourer?.leave()
  forgetTastes(table.friends)
}

/** Back to the first choice. */
function chooseAgain() {
  holds.releaseAll()
  sound.hush()
  overlay.speakAs(null)
  choice.start()
}

/** The choices are made, and the player sits at the table with a beer and nothing to smoke yet. */
function begin(place: Place, character: Character) {
  table = sitDown(place, character)
  remark = { line: '', left: 0 }
  sinceWarning = sinceBack = Infinity
  begging = 0
  backdrop.show(place)
  camera.aimAt(place, backdrop)
  if (place.outside) backdrop.load(place.outside)
  overlay.speakAs(character)
  const { lift } = rolling
  rolling = nothingRolled()
  rolling.lift = lift
  scene = new RollingScene(ink, view, character, supplies)
  // No packet slides away, and the Character says at once what there is to do.
  sinceStepOne = sinceHold = Infinity
  verdict = null
  camera.forget()
  judging = 0
}

/** Before each cigarette the player picks what it is rolled from. */
function openBag() {
  holds.releaseAll()
  sound.hush()
  overlay.speakAs(null)
  table.surprise = null
  table.trick.stop()
  table.chatter.stop()
  clearShots()
  bag.start(table.character, rollFrom)
}

function rollFrom(picked: Supplies) {
  supplies = picked
  const { tekero } = supplies
  scene = new (tekero ? MachineScene : RollingScene)(ink, view, table.character, supplies)
  overlay.speakAs(table.character)
  const { lift } = rolling
  // The first cigarette ever is the one to learn on.
  teacher = new Teacher(!hasRolled)
  rolling = new (tekero ? MachineRolling : Rolling)(supplies.filter !== null, onRolling)
  rolling.lift = lift
  table.mouth.throwAway()
  holds.releaseAll()
  sinceStepOne = 0
  verdict = null
  camera.forget()
  judging = 0
  held = { ...HELD_AT }
  swing = 3
}

function onRolling(event: RollingEvent) {
  sound.play(event)
  if (event !== 'jam') return
  table.effects.jam()
  table.chatter.react('jam')
  remark = { line: supplies.tekero!.lines.jam, left: BEER_LINE }
}

let last: Point = { x: 0, y: 0 }
const pointer = new Pointer(canvas, {
  press(at, touch) {
    sound.unlock()
    if (table.pourer?.isOffering) return false
    if (table.rounds.isOnPlayer) {
      table.rounds.tap()
      return false
    }
    const now = phase()
    // From here on fingers hold: see `holds`.
    if (now === 'sitting' || now === 'smoking' || now === 'over' || now === 'passing') return false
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
  if (table.pourer?.isOffering) return false
  // With a Shot in the hand, everything that could be held only says when to drink it.
  if (table.rounds.isOnPlayer) {
    table.rounds.tap()
    return false
  }
  const now = phase()
  // Beer goes with everything but Rolling, when touching the screen means handling paper.
  if (hold === 'drink') {
    if (now !== 'sitting' && now !== 'finished' && now !== 'smoking' && now !== 'over') return false
    if (hasBeer()) return true
    // The beer had to stay inside. Nothing moves, but the player hears why.
    remark = { line: table.character.outside.noBeer, left: OUTSIDE_LINE }
    return false
  }
  // Before it is lit, a finger or the mouse waves the cigarette about.
  if (now === 'finished' && by === 'key') lightUp()
  if (now === 'smoking' && !maySmoke()) {
    tryInVain()
    return false
  }
  return phase() === 'smoking'
})

// Skips on letting go, so that the same tap cannot also hold or press something on the other side.
// Whatever was held down before the door came does not count.
const startTap = (source: string | number) => {
  if (doorway) tap = source
}
const endTap = (source: string | number) => {
  if (tap === source) doorway?.skip()
}
window.addEventListener('pointerdown', (event) => startTap(event.pointerId))
window.addEventListener('pointerup', (event) => endTap(event.pointerId))
window.addEventListener('keydown', (event) => !event.repeat && startTap(event.key))
window.addEventListener('keyup', (event) => endTap(event.key))
window.addEventListener('pointerup', () => sound.unlock())
window.addEventListener('keydown', (event) => {
  if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) table.rounds.tap()
})

/** Applies what the finger did since the last call. Returns how far it went, in table units. */
function followFinger(dt: number, elapsed: number) {
  const { at } = pointer
  const dx = at.x - last.x
  const dy = at.y - last.y
  last = { ...at }
  if (waving) {
    held.x = clamp(held.x + dx / view.unit, -170, 46)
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
  if (now === 'smoking' && maySmoke() && (!smokes || smoking!.mustLetGo)) drawHoldIcon(ink, view, 'smoke', smokes)
  if (now !== 'rolling' && hasBeer() && drinking.level > 0 && (!drinks || drinking.mustLetGo)) drawHoldIcon(ink, view, 'drink', drinks)
}

/** Nobody talks or offers anything while there is a glass or a cigarette in front of your face. */
const isBusy = () => isToasting() || table.pourer?.isOffering || table.mouth.drinking.raised > 0.3 || (table.mouth.smoking?.raised ?? 0) > 0.3

/** From the moment Shots are on their way until the player has drunk theirs. */
const isToasting = () => table.rounds.isOnPlayer && table.rounds.phase !== 'tasting'

/** Looks at the finished cigarette for a moment, then stamps it. Waits while the player drinks. */
function tickVerdict(dt: number) {
  if (phase() !== 'finished') return
  const { character, mouth } = table
  const cigarette = rolling.cigarette!
  // Already now, so that the picture is ready to be sent by the time that is offered. A beer drunk since then belongs on it.
  if (verdict) camera.take({ cigarette, supplies, character, verdict, beers: mouth.drinking.beers })
  if (isBusy()) return
  verdict ??= giveVerdict(cigarette, character, supplies, mouth.body.step)
  const before = judging
  judging += dt
  if (before < COMMENT_AFTER && judging >= COMMENT_AFTER && (verdict.terrible || verdict.good)) table.chatter.react(verdict.terrible ? 'terrible' : 'good')
  if (before >= STAMP_AFTER || judging < STAMP_AFTER) return
  sound.stamp()
  swing = Math.max(swing, 2)
}

/** What the Character says about a new beer, after emptying this many. */
function beerLine(emptied: number) {
  const { newBeer } = table.character
  const turn = emptied - 1
  // The last two go on forever, in turns.
  const last = newBeer.length - 2
  return newBeer[turn < last ? turn : last + ((turn - last) % 2)]!
}

/** What the Character has to say about what just happened or the lack of a cigarette, or null. */
function smallTalk() {
  const { step } = table.mouth.body
  const { begging: pleas } = table.character
  if (remark.left > 0) return slur(remark.line, step)
  if (!table.mouth.body.desperate || begging % BEGGING.every > BEGGING.for) return null
  return slur(pleas[Math.floor(begging / BEGGING.every) % pleas.length]!, step)
}

/** Whether the player has found out how to smoke, and to drink where there is beer. */
const knowsHow = () => (hasBeer() ? tried.size === 2 : tried.has('smoke'))

/** What the Character says when there is nothing else to say, or null. */
function idleTalk() {
  const { mouth, outdoors, character } = table
  const { lines, outside } = character
  const { step } = mouth.body
  const now = phase()
  if (now === 'sitting' && !outdoors) {
    const isNews = mouth.drinking.level > 0 && (!tried.has('drink') || sinceHold > FORGOTTEN)
    return isNews ? slur(lines[wantsTouch ? 'arrivedByTouch' : 'arrivedByKeys'], step) : null
  }
  if (now === 'over') return outdoors ? slur(outside.over, step) : lines.over
  if (now === 'smoking' && !maySmoke()) return slur(outside.unfinished, step)
  if (now === 'smoking' && (!knowsHow() || sinceHold > FORGOTTEN)) {
    const how = wantsTouch ? 'smokeByTouch' : 'smokeByKeys'
    return hasBeer() ? lines[how] : slur(outside[how], step)
  }
  return outdoors && hasBeer() && mouth.drinking.level === 0 ? slur(outside.cupEmpty, step) : null
}

/** What somebody other than the Character says, and where they are, or null. */
function otherTalk() {
  const { place, outdoors, surprise, warnings } = table
  const { outside } = place
  if (!outside || table.mouth.drinking.raised > 0.3) return null
  const { warning, company } = outside
  if (sinceWarning < WARNING.for)
    return { says: { name: warning.name, line: warning.lines[(warnings - 1) % warning.lines.length]! }, at: null }
  if (surprise && sinceBack < SURPRISE_LINE) return { says: surprise.says, at: null }
  const line = outdoors?.line
  return line ? { says: { name: company!.name, line }, at: companyMouth() } : null
}

/** What the Character says now, or null. Nothing ever replaces what is `urgent`. Friends may talk over the rest for a moment. */
function ownTalk(): { line: string; urgent: boolean } | null {
  const lesson = currentLesson(rolling)
  const inPassing = smallTalk()
  if (inPassing && table.rounds.phase === 'tasting') return { line: inPassing, urgent: true }
  const isVerdict = phase() === 'finished' && !table.outdoors
  if (inPassing && !isVerdict) return { line: inPassing, urgent: true }
  if (lesson) return { line: { ...table.character.lines, ...supplies.tekero?.lines }[lesson], urgent: !hasRolled }
  if (isVerdict) return verdict && hasVerdict() ? { line: verdict.comment, urgent: false } : null
  const line = idleTalk()
  return line === null ? null : { line, urgent: phase() === 'smoking' && maySmoke() && !knowsHow() }
}

/** Lets the Friends talk whenever nobody else has anything to say. */
function tickTalk(dt: number) {
  const { chatter, pourer } = table
  const shy = pourer && !chatter.current ? embarrassed() : null
  if (shy) shy.talking = embarrassedTalk() !== null
  const own = ownTalk()
  if (own && !own.urgent) talk = { line: own.line, since: talk.line === own.line ? talk.since + dt : 0 }
  const isJudging = phase() === 'finished' && !hasVerdict()
  const waits = table.rounds.isEnding || own === null || (!own.urgent && (chatter.current !== null || talk.since > STANDING))
  chatter.tick(dt, waits && !doorway && !isBusy() && !isJudging && !otherTalk() && !pourer?.state)
  // It has its time to itself again afterwards.
  if (chatter.current) talk.since = 0
}

function updateOverlay() {
  const now = phase()
  const { mouth, outdoors, chatter, friendScene, rounds } = table
  const isTasting = rounds.phase === 'tasting'
  const busy = isBusy() || isTasting
  const { pourer, pourerScene, place, character } = table
  const isOffering = pourer?.isOffering === true
  const embarrasses = place.pourer?.embarrasses
  const protest = isOffering && embarrasses?.id === character.id ? slur(embarrasses.asPlayer, mouth.body.step) : null
  overlay.say(protest ?? (pourer?.state || chatter.current || (isBusy() && !currentLesson(rolling)) ? null : (ownTalk()?.line ?? null)))
  overlay.offerShot(isOffering ? { canRefuse: pourer.canRefuse, shy: pourer.insistence === TRICKY, dodges: pourer.insistence === TRICKY && !calm.matches } : null)
  const head = chatter.current && friendScene.headOf(chatter.current.friend)
  overlay.sayFriend(embarrassedTalk() ?? (head && { name: chatter.current!.friend.character.name, line: chatter.current!.line, head }))
  overlay.showCraving(mouth.body.craving, time, calm.matches)
  const given = now === 'finished' && !outdoors && judging >= STAMP_AFTER ? verdict : null
  const { y: middle, scale: unit } = view.layer(1)
  overlay.stampTitle(given && given.title, busy || table.pourer?.state != null, middle + HOME_EDGE * unit + STAMP_BELOW)
  overlay.look(faceOf(mouth.body, isTasting ? null : given, isTasting ? rounds.grade : null))
  const beer = beerPlace(view)
  const { x, y, scale } = view.at(beer.x, beer.y)
  const isDone = now === 'finished' ? hasVerdict() : now === 'sitting' || (now === 'over' && mouth.smoking!.over! > 1)
  // Somebody who may not smoke on here can also begin anew.
  const isStuck = now === 'smoking' && !maySmoke()
  const offers = !outdoors && (now === 'finished' ? hasVerdict() : now !== 'rolling')
  // On the glass itself, because other buttons may be right below.
  const near = { x, y: y - 66 * scale }
  overlay.offerBeer(offers && !busy && mouth.drinking.canOrder ? near : null)
  overlay.buttons({
    start: rolling.canRoll,
    light: now === 'finished' && !busy && hasVerdict(),
    send: now === 'finished' && !busy && hasVerdict() && !camera.failed,
    out: !maySmoke() && !busy && (isDone || isStuck),
    putOut: now === 'smoking' && !busy && mouth.smoking!.lit && mouth.smoking!.task !== 'putOut',
    back: outdoors !== null && !busy,
    shots: !busy && !pourer && mayHaveShots(),
    again: !outdoors && !busy && (isDone || isStuck),
    isFirst: now === 'sitting',
    nudgeStart: teacher.idle > 3,
    nudgeOut: sinceWarning < NUDGING,
  })
  // Last, because it keeps clear of the buttons.
  const pouring = pourerTalk()
  const face = pouring && pourerScene!.head
  const other = pouring ? { says: pouring, at: { x: face!.mouth.x + face!.half, y: face!.mouth.y } } : otherTalk()
  overlay.sayOther(other && other.says, other && other.at)
}

function drawGhost() {
  const lesson = teacher.showing(rolling)
  overlay.shout(lesson && (lesson === 'roll' && supplies.tekero ? TURN_WORD : MOVE_WORDS[lesson]))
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
  if (choice.open) return
  if (bag.open) {
    // Beer wears off, the Craving grows and the next Round gets closer while the player chooses, too.
    for (const { body } of [table.mouth, ...table.friends]) body.tick(dt)
    table.rounds.tick(dt, table.mouth.body.alcohol)
    table.pourer?.tick(dt, false)
    return bag.draw(time, faceOf(table.mouth.body, null))
  }
  const { effects, mouth, mouthScene, daze, trick, rounds } = table

  const stepBefore = rolling.step
  const travelled = followFinger(dt, elapsed)
  sound.rustle(stepBefore, travelled / elapsed)
  rolling.tick(dt)
  teacher.update(rolling, travelled, dt)

  const smokes = holds.has('smoke')
  const drinks = holds.has('drink')
  mouth.tick(dt, smokes, drinks, !rounds.isOnPlayer && !table.pourer?.isOffering)
  rounds.tick(dt, mouth.body.alcohol)
  table.pourer?.tick(dt, mayHaveShots() && !isBusy() && !sender.isOpen)
  table.pourerScene?.update(dt, calm.matches)
  shotRaised = calm.matches ? Number(holdsShot()) : clamp(shotRaised + (holdsShot() ? dt : -dt) / SHOT_RAISING, 0, 1)
  // A beer can still be on its way when the next cigarette is begun.
  trick.tick(dt, rounds.isOnPlayer || table.pourer?.isOffering === true || smokes || drinks || waving || rolling.step !== 'done' || (mouth.smoking?.reach ?? 0) > 0)
  mouthScene.toasting = isToasting()
  // For people who asked for less motion the hands are there or not, and never on their way.
  mouthScene.tricking = calm.matches ? Math.round(trick.raised) : trick.raised
  sound.breathe(mouth.smoking?.inhaling ?? 0, mouth.smoking?.lungs ?? 0)
  if (!isBusy()) remark.left -= dt
  sinceWarning += dt
  sinceBack += dt
  if (doorway) tickDoorway(dt)
  table.outdoors?.tick(dt, view.width / 2 / view.unit)
  if (mouth.body.desperate && begging === 0) table.chatter.react('desperate')
  begging = mouth.body.desperate ? begging + dt : 0
  tickFriends(dt)
  tickTalk(dt)
  // The finger is already followed, so what moves the view from here on cannot move the finger.
  const touching = rolling.grip !== null
  effects.update(mouth, time, dt, touching)
  daze.update(mouth.body, view, dt, rolling.step !== 'done', touching)
  // The head goes back with the Shot.
  const back = rounds.isOnPlayer && rounds.phase === 'tipping' ? Math.sin(rounds.tipped * Math.PI) * SHOT_TIP : 0
  // And up at whoever offers one.
  const up = table.pourerScene?.raised ?? 0
  view.tip = Math.max(lookUp, mouth.tip, back, (view.isWide ? POURER_TIP.wide : POURER_TIP.phone) * up * up * (3 - 2 * up))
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

  if (!doorway) updateOverlay()

  ink.begin(view.unit, time)
  if (!doorway?.covers) drawScene(smokes, drinks, dt)
  if (doorway) drawDoor(ink, view, doorway, calm.matches)
  effects.drawWords()
}

function tickFriends(dt: number) {
  const { drinking } = table.mouth
  const drunk = drinking.beers + (drinking.level > 0 ? 1 - drinking.level : 0)
  for (const friend of table.friends)
    friend.tick(dt, { drunk, serving: drinking.serving !== null, round: table.rounds.phase, outside: table.outdoors !== null, maySmoke: maySmoke(), calm: calm.matches })
  if (!doorway?.covers) table.friendScene.update(dt, table.outdoors !== null, calm.matches)
}

function tickDoorway(dt: number) {
  const passing = doorway!
  passing.tick(dt, passing.covers && backdrop.prepare(view))
  if (!passing.isThrough) return
  doorway = null
  overlay.speakAs(table.character)
  if (table.outdoors) table.effects.shiver()
}

/** The middle of what lies in the ashtray, on the screen. */
function overAshtray() {
  const { x, y, scale } = view.at(table.place.ashtray.x, table.place.ashtray.y)
  return { x, y: y - 5 * scale }
}

/** Everything there is to see where the player is now. */
function drawScene(smokes: boolean, drinks: boolean, dt: number) {
  const { place, character, mouthScene, effects, mouth, trick, daze, outdoors, surprise, leavings, friends, friendScene, rounds, pourerScene } = table
  const outside = outdoors && place.outside
  const onTable: Sight | null = surprise && { ...surprise, layer: 'near' }
  backdrop.draw(ink, view, daze, outdoors?.figures ?? (onTable && !surprise!.leaves ? [onTable] : []), pourerScene ? together(pourerScene, friendScene) : friendScene)
  if (outside) drawBeerOutside(ink, view, mouth.drinking, outside)
  else {
    friendScene.drawServices(ink, serverNow())
    drawEmpties(ink, view, mouth.drinking)
    drawHeaps(ink, view, leavings)
    drawAshtray(ink, view, place.ashtray, leavings)
    drawBeer(ink, view, mouth.drinking, serverNow())
    drawShot()
    if (place.server.from && [rounds, mouth.drinking, ...friends].some(({ serving }) => serving !== null)) friendScene.drawHeads(ink)
  }
  drawHaze(ink.ctx, view, daze)
  if (!outside) scene.draw(rolling, time, Math.min(1, sinceStepOne / 0.4))
  effects.drawBehind()
  if (!outside) mouthScene.drawGlass(mouth, beerPlace(view), time, 'glass')
  else if (outside.beer) mouthScene.drawGlass(mouth, outside.beerAt, time, outside.beer)
  // There is no table to drum on Outside.
  if (rolling.step === 'done' && !outside) mouthScene.drawFreeHand(mouth, time, dt, calm.matches)
  if (rolling.cigarette) mouthScene.drawCigarette(mouth, rolling.cigarette, supplies, held, outside ? null : overAshtray(), Math.sin(time * 13) * swing, time, dt)
  drawGhost()
  effects.drawFront(mouth, supplies.tobacco.strands[0]!)
  mouthScene.drawFace(mouth)
  if (shotRaised > 0 && rounds.glasses) drawHeldShot(ink, view, character.hands, rounds, shotRaised, place.shot)
  if (holdsShot()) drawTiming(ink, view, rounds, TEXTS.drinkShot, hasDrunkShot ? null : wantsTouch ? TEXTS.howToDrinkShot : TEXTS.howToDrinkShotByKeys)
  if (trick.kind === 'goggles') drawGoggles(ink, view, character.hands, mouthScene.tricking)
  // Whoever sat in the player's seat gets up and shuffles off.
  if (onTable && surprise!.leaves && sinceBack < LEAVING) backdrop.drawFigure(ink.ctx, view, { ...onTable, x: onTable.x + 900 * (sinceBack / LEAVING) ** 2 })
  if (outdoors?.passing && !calm.matches) drawHeadlights(ink.ctx, view, outdoors.passing)
  if (!rounds.isOnPlayer && !table.pourer?.isOffering) drawHoldIcons(smokes, drinks)
}

/** Whose arm brings things: the Pourer's own while they are there. */
function serverNow() {
  const { place, pourerScene } = table
  return pourerScene?.raised ? { ...place.server, from: pourerScene.hands } : place.server
}

/** Whether the player has their Shot in the hand. */
const holdsShot = () => table.rounds.isOnPlayer && (table.rounds.phase === 'aiming' || table.rounds.phase === 'tipping')

/** The player's Shot while nobody holds it, or being brought. */
function drawShot() {
  const { rounds, place } = table
  if (!rounds.joined) return
  const bringing = servingShots(rounds)
  const spot = shotSpot(view)
  if (bringing !== null) drawService(ink, view, (at) => drawShotGlass(ink, at, place.shot, true), spot, serverNow(), bringing)
  else if (rounds.glasses && shotRaised === 0) drawShotGlass(ink, spot, place.shot, rounds.glasses === 'full')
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

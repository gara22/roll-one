# Roll One

A cartoony first-person browser game about rolling cigarettes, smoking them and drinking beer, made as a joke for friends.

## Working on it

```sh
npm install
npm run dev      # play it locally, reloads as you edit
npm test         # check the rules
npm run build    # check types and write the finished game to dist/
```

`dist/` is plain static files that work from any address, so putting the game online means copying that folder to a host.

The game's name lives in `.env`. The vocabulary is in [CONTEXT.md](CONTEXT.md).

## Where things are

- `src/rolling/`: the rules of Rolling, in table units, without drawing or input. `machine.ts` has those for a Tekerő, drawn by `src/draw/machineScene.ts`.
- `src/mouth/`: the rules of smoking and drinking, without drawing or input. `mouth.ts` is where the two meet.
- `src/round.ts`: the rules of a Round of Shots: the timing and its grades, who reacts when, and when the next one can be ordered. `REACHES`, `SPEED`, `PATIENCE` and `PAUSE` at its top decide how hard it is. `onRound` in `src/main.ts` says what comes of it, and `src/draw/shots.ts` draws the glasses and the bar. What everybody says about a Shot is `shots` in `src/character.ts`, and `liked`, `complained` and `coughed` under `asFriend`. What a Place pours, and in which glass, is `shot` in its `place.ts`. `src/draw/crestGlass.ts` draws the one of Baktó.
- `src/pourer.ts`: the rules of a Pourer: when they come with an offer, and how they get pushier with every no. The times at its top decide how much of a nuisance they are. `onPourer` in `src/main.ts` says what comes of an answer, and `src/draw/pourer.ts` draws them.
- `src/ashtray.ts`: what smoking leaves at the table: ash and stubs in the ashtray, and ash that fell next to it.
- `src/choice.ts`: the two choices that start the game. After them the player sits at the table with a beer, and rolls when they want to: `begin` and `phase` in `src/main.ts`. `src/memory.ts` remembers the last ones, and the last items from each Bag.
- `src/bag.ts`: the open Bag, where the player picks paper, filter and tobacco before each cigarette.
- `src/body.ts`: how drunk the Character is and how full the Craving is. `src/daze.ts` turns that into what happens to the view, and `src/draw/haze.ts` draws the double vision and the warm colours. `src/slur.ts` makes a line sound drunk.
- `src/doorway.ts`: the moment at the door on the way Outside and back, drawn by `src/draw/door.ts`. `src/outside.ts` has what goes on there by itself: who drives past, and what the other smoker does.
- `src/trick.ts`: the Party trick of a Character: when it comes and how long it stays. Péter Úr's goggles are drawn by `src/draw/goggles.ts`. Another one needs a name in `Trick`, a drawing that `drawScene` in `src/main.ts` calls, and `trick` in `src/character.ts`.
- `src/friends.ts`: the Friends: who comes along, and how each of them drinks, gets drunk and smokes. Between one and three of the other Characters come, as many as there are. The Host of the Place always does. `src/chatter.ts` decides who of them says what and when. What they say is under `asFriend` in `src/character.ts`, in one list for each occasion, of any length.
- `src/draw/friends.ts`: draws the Friends 24 times a second, on sheets that `src/draw/backdrop.ts` shows again in the frames between. `seats.ts` says where they sit, on a phone and on a wide screen, and where they stand Outside. `doll.ts` cuts them from their Portrait.
- `src/holds.ts`: what the player holds down, by finger, key or mouse button.
- `src/cigarette.ts`: a finished cigarette as plain data, and `measure()` to sum it up.
- `src/verdict/`: the Verdict. `verdict.ts` has the rules and `comments.ts` all its Hungarian titles and comments.
- `src/camera.ts`: takes the snapshot of each finished cigarette and has the file ready before the player taps "Elküldöm". `src/draw/snapshot.ts` draws it and `src/png.ts` makes the file, in a worker. `src/sender.ts` opens the share menu, or shows the picture to save or copy where there is none. Sharing needs https. The link is the address the game was opened from.
- `src/places/`: one folder per Place, see below.
- `src/draw/`: everything drawn on the canvas. `src/view.ts` turns table positions into screen positions.
- `src/character.ts`: the Characters, with their looks and everything they say apart from Verdicts. One added to `CHARACTERS` can be chosen, without other code, once they have a Portrait, a Bag, comments for the Verdict and `asFriend`. They then come along as a Friend, too. Everybody has bare forearms.
- `src/portraits/`: the Portraits, one folder per Character with one picture for each face. `index.ts` decides which face they make (`faceOf`), and which titles are terrible enough for a face of their own is `TERRIBLE` in `src/verdict/comments.ts`. `portraitOf` in `index.ts` finds the four pictures, `everyday`, `drunk`, `craving` and `terrible`, which all have the frame of the ones there. The folder is named after the `id` of the Character. For a Friend, `everyday` and `drunk` need the ids that `src/draw/doll.ts` explains: `head`, `back` for what is behind the neck, and `busy` for hands or a cigarette that a Friend does without. `everyday` also has `standing`, the rest of the body, which is only seen Outside or beside the table.
- `src/supplies.ts`: every item of every Bag, with its name, looks and what its owner says about it. One added to a list can be chosen, up to 10 per slot. A Bag can have more than one lighter; they need no choice. A Bag with a `tekero` gets a fourth pocket. A paper with a `picture` is covered by it, like the stickers of Karezs in `src/stickers/`: the Bag shows all of it, and the sheet the `part` of it that has the shape of the sheet, 220 × 150. `front` says which height of the sheet faces the player once it is rolled. The file is imported at the top of `src/supplies.ts`. `src/draw/items.ts` draws them in the Bag, `src/draw/paper.ts` what is on the paper.
- `src/texts.ts`: the other Hungarian text.

## Places

A folder in `src/places/` is a Place. Adding one needs no other code. It holds:

- `place.ts`: its name, its line on the choosing screen and its settings, described in `src/places/place.ts`. With `host`, the `id` of a Character, that one is its Host: always there, as the player or as a Friend.
- `far`, `middle` and `near`: three pictures (`.svg`, `.webp`, `.png` or `.jpg`) that lie behind each other. The near one is the table, seen from the player's seat. Everything but the far one needs a see-through background.
- `pourer/`, only with a `pourer` in `place.ts`, which has what they say: four pictures of them, `friendly`, `offended`, `pushy` and `delighted`, in the frame of the ones of Baktó.
- `mirages/`, optional: small pictures of what a drunk or desperate Character sees there, such as a car with eyes. `mirages` in `place.ts` says where each one stands, with the middle of its foot at that spot, and when it shows. One unit is one unit of its `width` and `height`.
- `outside/`, only if smoking is not permitted: the same three pictures for its Outside, see below.
- `surprises/`, optional: small pictures of what may have changed at the table while the player was Outside, named under `surprises` in the settings of the Outside.

An Outside needs no other code either. Everything about it is in `outside` in `place.ts`, including what the barman says to whoever lights up inside and what the other smoker says. Its folder holds:

- `far`, `middle` and `near`, as above. The near one is whatever stands right in front of you. The beer stands on it at `beerAt`, in table units, which are not the units of the pictures: try it out. With `beer: null` it has to stay inside. Whoever reaches for it then only complains, with `noBeer` in `src/character.ts`.
- `figures/`: small pictures of what comes and goes: `traffic`, which has to face the way it drives, and `company`, once as usual and once inhaling. Both are optional.
- `mirages/`, optional, as above.

All pictures have the same frame, 2900 × 2150 units, with the middle of the table 1450 from the left and 1500 from the top. The back edge of the table is at 1306 from the top.

- A phone held upright shows only the middle 400 or so units, so whatever makes the Place recognisable belongs there.
- Looking at the table, a phone held upright shows only what is below about 1015 from the top, and a wide screen what is below about 1155. The rest above is the ceiling or the sky, which comes into sight when the view tips back.
- Pictures must reach the edges, and the far and middle ones must go on behind the table, because the layers shift.

The choosing screen shows the same pictures, from about 1030 to 1460 from the top, with the name over the lower left of the table.

To look around in one, `?tip=1` tips the view all the way back (0 to 1) and `?sway=40` leans aside (-40 to 40).

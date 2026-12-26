# Roll One

A cartoony first-person browser game about rolling cigarettes, made as a joke for friends.

## Working on it

```sh
npm install
npm run dev      # play it locally, reloads as you edit
npm run build    # check types and write the finished game to dist/
```

`dist/` is plain static files that work from any address, so putting the game online means copying that folder to a host.

The game's name lives in `.env`. The vocabulary is in [CONTEXT.md](CONTEXT.md).

## Where things are

- `src/rolling/`: the rules of Rolling, in table units, without drawing or input.
- `src/cigarette.ts`: a finished cigarette as plain data, and `measure()` to sum it up.
- `src/draw/`: everything drawn on the canvas. `src/view.ts` turns table positions into screen positions.
- `src/character.ts`, `src/supplies.ts`, `src/texts.ts`: looks and Hungarian text, as data.

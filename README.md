# Roll One

A cartoony first-person browser game about rolling cigarettes, made as a joke for friends.

Play it at https://gara22.github.io/roll-one/

## Working on it

```sh
npm install
npm run dev      # play it locally, reloads as you edit
npm run build    # check types and write the finished game to dist/
```

Every push to `main` publishes to GitHub Pages. `dist/` is plain static files that work from any address, so moving to another host means copying that folder.

The game's name lives in `.env`. The vocabulary is in [CONTEXT.md](CONTEXT.md).

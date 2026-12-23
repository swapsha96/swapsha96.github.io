# swapnil.wtf

Swap 96: a handheld console built like an electric guitar. Plain JavaScript and three.js, with no build step.

- `site/` is exactly what gets deployed. Push to `main` and GitHub Pages publishes it.
- `site/themes.js` holds the guitar looks. `site/index.html` holds the links and the words.
- `site/carts/` holds the games. `test/CARTRIDGES.md` explains how to write one.
- `npm run dev` serves it locally. `npm i && npm test` plays it in Chrome (set `CHROME` to the browser's path).

The earlier Game Boy site is on the `gameboy` branch.

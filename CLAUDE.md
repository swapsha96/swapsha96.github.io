# swapnil.wtf (Swap 96)

Swapnil's personal website: a 3D handheld console built like an electric guitar, with game cartridges about him.
It should feel fun, a bit crazy and unmistakably his. The default look matches his own blue (sea foam) guitar.

## Layout
- `site/` is exactly what gets deployed. Plain ES modules and vendored three.js, no build step and no bundling.
  - `index.html` page, styles, links panel, controls panel · `main.js` input, camera, loop · `body.js` 3D console
  - `themes.js` guitar looks · `guitar.js` real-guitar input by pitch · `home.js` screen with no cartridge in
  - `os.js` kit shared by the games: palette, pixel text, Tiny Swapnil, sound, saved scores
  - `carts/` riff, lift, ship, cable
- `test/CARTRIDGES.md` is the contract for writing a cartridge. Read it first.
- `.github/workflows/ci.yml` publishes `site/` to GitHub Pages on every push to `main`.
- Branches: `gameboy` is the previous site, kept for going back. `rebuild` and `wip/gba-console-refactor` are local
  drafts he rejected: don't reuse their ideas, and don't delete them unless he asks.

## Checking work
- `npm i && npm test`. The browser test needs Chrome:
  `CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm test`
- `node test/cart.mjs lift '30 ! a 60 !'` plays one cartridge and saves a contact sheet in `test/out/`.
- `node test/page.mjs name 720 900 'hour=20' 'dbg.step(100)'` screenshots the whole page. Look at 390, 720 and 1440 wide.

## Rules
- What the screen says is what the keyboard does: A is A, B is B. Every working key must appear in the on-screen list.
- No Fender name, logo, headstock or body shape. No recognisable tunes. Invent no facts, employers or numbers about him.
- Sound can't be checked by a test, so ask him to listen.
- Ask before anything that changes the live site: pushing to `main` deploys it.

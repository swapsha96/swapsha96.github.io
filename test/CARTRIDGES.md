# SWAP 96 cartridge contract
SWAP 96 is Swapnil's own fictional handheld console, built like an electric guitar (candy-red lacquer body, mint pickguard,
chrome whammy bar, chrome knobs). It is the whole of his personal website. Each cartridge is a tiny, very polished game about him.
Visitors are recruiters, friends and strangers: they must understand a game in 3 seconds and laugh or grin within 20.
Swapnil: lead backend engineer from India, long wavy hair, beard, tweed overshirt. Plays guitar, lifts weights, plays video games,
"likes to believe he's Batman but is just an engineer who loves a good laugh". Invent no employers, credentials or numbers about him.

One ES module per cart: `site/carts/<id>.js`. Import only from `../os.js` (read it all first; do not edit it). No other files, no libraries, no assets.
```js
export default {
  id:'lift', title:'One more rep', color:'#ffc145',            // cartridge plastic
  label(g,w,h){...},      // draw cart sticker art, called once on a w×h (240×200) canvas; pixel-ish, bold, readable at 90px wide, include the title in 'big' font
  start(api){ return { update(dt, input){}, draw(g){}, stop(){} } }
}
```
- Screen is W×H = 240×180, `g` a 2D context with imageSmoothing off. draw() repaints the whole screen each frame. Integer coordinates only. No gradients, no shadowBlur, no antialiased shapes (fillRect, or plot circles by rows). Colours: PAL plus a few neighbours.
- update(dt): seconds, already clamped to ≤0.05. Use dt for all motion. No timers, no rAF, no DOM, no listeners, no Date.now.
- input: `input.down.a` (held) and `input.hit.a` (true only for the frame it was pressed), `input.up.a` (released this frame) for: up down left right a b start. `input.whammy` is -1..1 (0 at rest).
- api.shake(0..1) shakes the physical console. api.flash() blinks its LED. Use on big moments, sparingly.
- Every game: a title screen with Tiny Swapnil and "A to start" (A must start it), play lasting 30–60 s, a result screen with score, best (save.get/set) and one line of his trash talk (rotate several; dry, warm, self-mocking, never mean), "A: again". The console itself handles ejecting; never mention it. Never trap the player.
- Text: 'small' font is 16px tall incl. leading, 7px a character, so 32 characters fit. 'big' is 8px a character, 28 fit. Never let text overlap or clip. Contrast must be strong.
- Playable on keyboard, mouse-clicked 3D buttons and phone thumbs, so be forgiving on timing.
- Game feel is the job: anticipation, squash, hit-stop, particles, sound on every action, escalating music/tension. Original music only: never a recognisable tune.
- The harness: `node test/cart.mjs <id> '<script>' ` plays the cart headlessly and saves a contact sheet PNG. See the file's header. Look at the sheet; iterate at most 3 rounds.

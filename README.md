# Snow & Wood

A single-file, dependency-free 3D survival-crafting game. You wake with nothing at the edge of a mountain valley, find a border collie, trap small game for furs, and raise a log cabin piece by piece — then make it a home before the snow takes you.

Everything is generated at runtime from plain JavaScript and WebGL2: textures, meshes, animation, weather and sound. No images, libraries, fonts or network requests.

![Snow & Wood — the finished cabin](docs/cabin.jpg)

## Play

Open `index.html` in a modern browser, or serve the repo and open it:

```sh
node tools/debug-server.mjs 8080
# http://127.0.0.1:8080/index.html
```

On a phone, open the same URL (or `?touch=1` on desktop to preview the touch UI).

## Controls

### Desktop

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` / arrows | Move (camera-relative) |
| Double-tap `W` (or `↑`) | Run while holding forward (`Shift` still works as a fallback) |
| `Space` | Jump |
| Click the world, then move the mouse | Look around (pointer lock captures the cursor) |
| Mouse drag | Look around when pointer lock is unavailable |
| Mouse wheel | Zoom camera |
| `E` (or click the prompt) | Use / pick up / place / chop / talk |
| `C` or `Tab` | Open the satchel & crafting sheet |
| `F` | Eat the best food you're carrying |
| `M` | Sound on/off |
| `Esc` | Release the mouse / close the sheet |

Pointer lock releases automatically when a sheet opens or the window loses focus; closing a sheet leaves the mouse free, so click the world again to resume mouse-look. Top-right HUD buttons need the cursor, so press `Esc` first (keyboard shortcuts like `C`, `F`, and `M` still work while captured).

### Touch

- Left stick moves (push to the rim to run).
- Drag anywhere on the world to look.
- The contextual action button appears at bottom-right near anything you can use.
- Round buttons top-right: satchel/craft, quick eat, sound. Jump sits above the action button.

## What's in the woods

- **A border collie** waits at an abandoned trapper's camp by the pond. Say hello and it follows you, sits when you stop, looks at you, and barks a warning when the bear is near. You can pet it.
- **Small game** — hares — live around three burrows. A snare only catches anything if you set it near a burrow. Collect a caught hare for a pelt and raw meat, and pick your snare back up.
- **The bear** ambles along a patrol in the eastern woods and will chase and maul you if you get close. It is faster than a walk but slower than a run. Cabins have doors for a reason.
- **A rocky outcrop** holds flint-like sharp stones; loose fieldstones and sticks are scattered around the valley. Sticks regrow over time.
- **Berry bushes** carry four ripe berries at a time and regrow. Berries, raw meat and cooked meat restore different amounts of vitality.
- **The high country** above the snow line is beautiful — and lethal without full furs. It hides rusty ironstone and pale quartz crystals, which you break out with an axe.
- **Your cabin site** is marked by survey stakes at the end of the trail. You build the footing, log walls and pole roof physically, then add the fittings.
- **The cabin shell**: 5 stone footing → 8 wall logs (one tree, carried one at a time) → 5 roof poles from saplings.
- **Five more things to craft and build for the cabin**:
  1. **Hearth** — stone firebox, chimney, real firelight and smoke; cook raw meat into cooked meat.
  2. **Fur Bed** — rest inside to heal fully and wake by the cabin from then on.
  3. **Timber Door** — iron-bound plank door that swings open as you approach.
  4. **Glass Windows** — warm amber panes on three walls.
  5. **Hanging Lantern** — a lit porch lantern beside the door.

  Building all five completes the game (and you can keep wandering afterwards).

The valley's old trails lead to the camp, the outcrop and up the mountain. There is no quest log, map marker or tutorial checklist — prompts only appear for what is within arm's reach, and the satchel lists recipes and what you have.

<details>
<summary>Recipe reference (spoilers)</summary>

| Item | Cost | Where |
| --- | --- | --- |
| Snare Trap | 3 sticks | satchel; reusable after collecting a hare |
| Stone Axe | 1 sharp stone + 1 stick | satchel |
| Fur Boots / Pants / Shirt / Hat / Gloves | 1 pelt each | satchel |
| Footing | 5 stones | cabin site |
| Log walls | 8 trees → carry each log to the site | forest |
| Roof | 5 saplings → carry each pole to the site | around the clearing |
| Hearth | 6 stones + 3 sticks | cabin fittings |
| Fur Bed | 3 sticks + 2 pelts | cabin fittings |
| Timber Door | 3 sticks + 1 ironstone | cabin fittings |
| Glass Windows | 2 sticks + 2 quartz | cabin fittings |
| Hanging Lantern | 2 sticks + 1 ironstone + 1 quartz | cabin fittings |

Only the full five-piece fur outfit stops the cold; missing pieces drain warmth quickly once you're above the snow line, and at zero warmth your vitality drains. Dying only sends you back to the valley trail (or your cabin, after you've built the bed) with your things.

</details>

## Screenshots

| | |
| --- | --- |
| ![Title](docs/title.jpg) | ![High country](docs/snow.jpg) |
| ![The camp](docs/camp.jpg) | ![Mobile](docs/mobile.jpg) |

## Project layout

`index.html` is built by concatenating the small modules below — there is no bundler and no runtime dependency. Committing the built `index.html` keeps the game playable straight from the repo.

```
src/template.html, src/style.css
src/js/00-core.js       math, RNG, noise
src/js/10-atlas.js      procedural 4x4 texture atlas, detail map, particle sprites
src/js/12-mesh.js       MeshBuilder + dynamic mesh uploads
src/js/14-shaders.js    WebGL2 GLSL (lit world, shadows, sky, water, particles)
src/js/16-render.js     renderer, shadow maps, particle system
src/js/20-audio.js      procedural WebAudio soundscape and foley
src/js/30-world.js      terrain layout/heights, trails, water, distant peaks
src/js/32-nature.js     trees, rocks, grass, camp, warrens, pickups, bushes
src/js/34-cabin.js      cabin mesh/stages, door, windows, hearth, bed, lantern
src/js/35-creatures.js  player, collie, bear and hare rigs + animation
src/js/36-state.js      inventory, recipes, traps/hare AI, dog/bear AI, vitals
src/js/42-player.js     player controller, camera, collisions, interaction logic
src/js/45-ui.js         HUD, icons, satchel sheet, intro/ending, desktop+touch input
src/js/50-game.js       loop, simulation orchestration, render passes, ambience
src/js/99-boot.js       boot + window.__sw debug API
tools/                  dev server, scripted playtest, screenshot tool
tests/                  Playwright specs for desktop, mobile and input modality
```

Build after editing `src/`:

```sh
node build.mjs
```

## Debug tools

These are intentionally kept in the repo for future iteration.

### In-game debug overlay

Open `index.html?debug=1`. A small monospace panel reports fps, position, camera, vitals, cabin stage, inventory, wear, dog/bear/trap/hare state and the current prompt.

| Key (debug mode only) | Action |
| --- | --- |
| `` ` `` | Show / hide the overlay |
| `]` | +5 sticks, +5 stones, +1 pelt |
| `[` | Freeze / unfreeze the bear |
| `T` | Teleport near the western warren |
| `Y` | Teleport to the snow line |

Query flags: `?debug=1` (overlay + keys), `?touch=1` (force touch UI), `?touch=0` (force desktop UI), `?skipintro=1` (skip the title via the debug start path).

### `window.__sw` console API

`window.__sw` is always available once booted and backs the tests and tools:

- `snapshot()` — JSON-friendly state (position, prompt, inventory, wear, cabin, traps, hares, dog, bear, stats, fps, mode).
- `start()`, `teleport(x, z, yaw?)`, `face(yaw)`, `interact()`, `prompt()`
- `give(key, n)`, `setWear(flags)`, `wearAll()`, `craft(id)`, `buildAddon(id)`, `eat(kind)`
- `openCraft(opts)`, `closeCraft()`, `forceCabin(state)`, `finishNow()`
- `timeScale(n)`, `freezeBear(on)`, `setInvincible(on)`
- Raw references: `G`, `World`, `Player`, `Game`, `R`, `FX`, `AudioSys`, `TouchUI`, `Input`, `SITE`, `SPAWN`, `POND`, `CAMP`, `SNOWLINE`, `Rigs`, plus helpers `H`, `snowAmountAt`, `terrainSlope`, `canSetTrapAt`, `pathDistance`, `groundY`, `getPlayerCalls`, `getCabinBoxes`, `trapTrackHint`, `updateBear`, `resetBear`.

### CLI tools

```sh
npm install                      # Playwright only (dev dependency)
npx playwright install chromium

node tools/playtest.mjs          # scripted full-arc debug playthrough (desktop)
node tools/playtest.mjs --mobile # same arc driving the touch layout
node tools/screenshots.mjs       # refresh docs/*.jpg
node tools/debug-server.mjs 8080 # tiny no-cache static server
```

`tools/playtest.mjs`, `tools/debug-server.mjs` and `tools/screenshots.mjs` spawn their own server on a private port unless `BASE_URL` is set.

## Tests

Playwright specs in `tests/` cover boot/title, desktop keyboard/mouse, the full stick→snare→hare→furs→axe→tree→log→cabin→fittings→ending arc, snow gating and mining, the bear, touch layout, real CDP touch joystick/look/jump/action input, and input-modality switching.

```sh
npm test                 # builds index.html, then runs everything
npm run test:desktop
npm run test:mobile      # mobile + input-mode specs
```

The headless config uses software WebGL (`--enable-unsafe-swiftshader`, `DISPLAY` removed) so it runs on headless CI; the game itself is tuned for real GPUs at 60 fps. If Chromium's system libraries are missing on Linux, run `npx playwright install --with-deps chromium` once.

## Deployment

`.github/workflows/pages.yml` rebuilds `index.html` from `src/` and deploys it as a GitHub Pages artifact on pushes to `main` or `master`, plus manual runs from the Actions tab.

To enable it on the GitHub side: **Settings → Pages → Build and deployment → Source: GitHub Actions**, then push (or run the **Deploy to GitHub Pages** workflow manually). No build dependencies are installed in CI — `build.mjs` only uses Node built-ins.

## Notes

- Third-person camera only. Desktop mouse-look uses pointer lock (click the world to capture, `Esc` releases) with drag-look as a fallback when pointer lock is unavailable; touch always uses drag-to-look.
- Touch uses a lower pixel ratio cap (1.2 vs 1.6) and a smaller static shadow map (1024 vs 2048) for mobile GPUs.
- Rendering: 144×144 heightfield terrain, merged static forest/rocks/grass, cached static shadow map plus a per-frame dynamic shadow map, procedural atlas tiles, particle weather/smoke/fire, and a WebAudio-only soundtrack (wind, birds, quiet pad chords, foley).

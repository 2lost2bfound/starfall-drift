# starfall-drift

[![make.fun · space game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/2lost2bfound/starfall-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/2lost2bfound/starfall-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

STARFALL DRIFT is a hand-flown survey of the outer field: one ship, eight worlds, three minutes and a tank of fuel. Fly with inertia, choose a route that pays for itself, hold a scan over each world to learn what it kept, and bring six discoveries home before the clock runs out.

## Play

Open `game/index.html` in a desktop browser, or serve the folder with `node serve.ts` and visit http://localhost:8080.

- W thrust, A/D turn, S brake, Shift boost (burns fuel faster)
- Hold Space near a world to scan it; hold Space inside the station ring to dock
- Every world can be scanned once: a fuel cache, a relic, or a chart fragment that reveals the Ninth
- Six discoveries open the docking seal; score is discoveries, relics and the time you bring back

## Files

`game/index.html` and `game/src/` hold the game in plain ES modules: `main.js` (loop and state), `ship.js` (flight and fuel), `world.js` (planets, scan yields, lore), `render.js` (starfield, planets, effects), `hud.js` (bars, clock, log), `input.js`, `config.js`, `random.js` (seeded staging), `shots.js` (screenshot states). `main.ts` hands the game and its screenshots to make.fun and writes the dossier with the vendored `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>

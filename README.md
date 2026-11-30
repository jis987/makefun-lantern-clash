# makefun-lantern-clash

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/jis987/makefun-lantern-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/jis987/makefun-lantern-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Lantern Clash.** Two fighters, one rooftop, no mercy after dark. EMBER, the Rooftop Flame, meets GALE, the Night Wind, on a lantern-lit rooftop at dusk — best of three rounds, 60 seconds a round, with punches, kicks, jumping kicks, blocks and a meter-fed fireball each. Hits land with hitstop, sparks and screen shake; a blocked hit chips and builds meter; two fireballs meeting head-on cancel in a flash.

The code is split by job: `game/js/config.js` (every tuned number), `game/js/fighter.js` (the state machine: idle, walk, jump, block, attacks, hit, KO), `game/js/moves.js` (projectiles and attack resolution), `game/js/stage.js` (the dusk rooftop, pagodas, swaying lanterns), `game/js/draw.js` (the vector fighters and their poses), `game/js/effects.js` (sparks, shake, hitstop), `game/js/ai.js` (the CPU brain), `game/js/screens.js` (title, HUD, banners, match end), `game/js/audio.js` (synthesized sound, no audio files), `game/js/input.js` (shared-keyboard controls) and `game/js/main.js` (the loop and the round flow). Fully original art, characters and sound; no assets, no network, just static files.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That hands the game in (copies `game/` and `screenshots/` to the output and writes `dossier.json`). To play, serve `game/` with any static server and open `index.html`.

P1 (EMBER): A/D move · W jump · S block · F punch · G kick · H fireball. P2 (GALE): ←/→ move · ↑ jump · ↓ block · . punch · / kick · , fireball (numpad 1/2/3 work too). 1/2/3 or click for the menu, P pauses, M mutes, R rematches.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zpha5r25&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>

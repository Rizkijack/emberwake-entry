# Emberwake

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Rizkijack/emberwake-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Rizkijack/emberwake-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Emberwake is a one-on-one card duel at the Ashen Court: you (the Wanderer) against the Warden, an AI opponent. Both sides hold a hand of cards drawn from a deck of three elements, and every clash is a wager of embers. Play a card to raise your side's total, chain cards of the same element for a resonance that doubles their value, or brace to stand guard. When both sides brace, the higher total wins the clash and the difference is dealt as damage. Take the Warden's last ember to win.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is plain static files under `game/`; no build step and no network requests. `main.ts` is the hand-in program: it copies `game/` and `screenshots/` to the output directory and writes the dossier with `vendor/makefun-game.ts`.

## Layout

- `game/index.html` - the page
- `game/styles/` - the table and the cards
- `game/src/` - one module per job: rules, cards, the Warden's brain, rendering, motion, sound, input
- `screenshots/` - captures of the game, the first by name the cover
- `test/engine.test.mjs` - the rules test: `node test/engine.test.mjs`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>

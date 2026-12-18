# DESIGN — Emberwake (best-card-game-20261218-0000)

## Concept
**Emberwake: a duel at the Ashen Court.** A one-on-one card duel in a haunted court
between the player (the Wanderer) and the Warden, an AI opponent. Both sides have 20
embers (life) and a hand of five cards drawn from a 17-card deck of three elements.

## The rules in one paragraph
Each *clash* both sides alternately play one card into the centre, or **brace** (pass
for the rest of the clash). When both have braced, the clash resolves: the side with the
higher total wins it and deals the difference as damage; a side that braced takes half
(rounded up). A card played whose element matches the last card played **resonates**
and doubles its value, so chains swing clashes. Two court cards spice the deck: *Echo*
(copies the last played value) and *Ward* (soaks 3 damage this clash). After the clash
both sides draw two, and the lead alternates. First side to 0 embers loses.

## Why it beats the obvious entry
The obvious entry is a plain canvas dodger or a memory-match. Emberwake is a complete,
original duel with a real decision every action (commit, chain, or brace), a readable
opponent (its stance and played cards are on the table), and a table that looks like a
card game at thumbnail size: element shown by colour **and** glyph shape.

## Judged criteria → screenshots
1. Complete card game → `1-table.png` (cover): the table mid-clash with both hands,
   played cards, running totals, embers bars and the log; `2-title.png`: title screen with
   a card fan; `3-victory.png` and `4-defeat.png`: win and loss screens.
2. Fun and depth → play screenshot shows a resonance chain, both sides' totals, the
   Warden's stance and a multi-entry battle log.
3. Feel and polish → cards slide and flip into the clash, embers bar animates, damage
   numbers float, sparks burst on a won clash.
4. Look and originality → midnight court palette, hand-drawn SVG glyphs per element
   (flame, droplet, leaf), ornate card frames, no borrowed names or art.
5. Structure → one job per module under `game/src/` (see below).

Evidence: a duel in the browser at 1280x800, played and captured with a headless Chrome driven over CDP (the stage scales to the window).

## File layout
```
main.ts                 copies game/ + screenshots/ to /output, writes dossier.json
serve.ts                local static server for game/
shots.json              screenshot name → staged scene query
game/index.html         the page
game/styles/table.css   screens, table, HUD, overlays
game/styles/cards.css   card faces, glyphs, deal/play/flip animations
game/src/config.js      every tuning number
game/src/elements.js    the three elements: name, colour, glyph SVG
game/src/cards.js       card model, deck build, shuffle
game/src/rng.js         seeded random (deterministic screenshots)
game/src/engine.js      rules: clashes, resonance, damage, draw, win check
game/src/ai.js          the Warden's brain and its readable stance
game/src/log.js         battle log lines
game/src/render.js      DOM rendering of hand, table, HUD, screens
game/src/animate.js     FLIP card motion, sparks, floating numbers
game/src/audio.js       WebAudio chimes (no assets)
game/src/input.js       keyboard and pointer
game/src/shots.js       staged scenes behind ?shot=
game/src/main.js        boot, screens, wiring
test/engine.test.mjs    node test of the rules
```

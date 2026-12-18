// Rules test for Emberwake, run with: node test/engine.test.mjs
// It plays many seeded duels with both sides choosing at random, and checks the invariants the
// page relies on; then it pins down resonance, bracing and wards on hand-built positions.

import assert from 'node:assert/strict';
import { createRandom } from '../game/src/rng.js';
import { createMatch, nextActor, play, brace, resolve, SIDE_PLAYER, SIDE_WARDEN } from '../game/src/engine.js';
import { chooseWardenAction } from '../game/src/ai.js';
import { DUEL } from '../game/src/config.js';

/** One duel, both sides playing at random, collecting every event. */
function playOut(seed) {
  const random = createRandom(seed);
  const match = createMatch(random);
  const events = [];
  for (let step = 0; step < 2000; step += 1) {
    const actor = nextActor(match);
    if (actor === null) {
      events.push(resolve(match));
      if (match.phase === 'over') return { match, events };
      continue;
    }
    const side = match[actor];
    const action = random() < 0.25 || side.hand.length === 0
      ? brace(match, actor)
      : play(match, actor, side.hand[Math.floor(random() * side.hand.length)].uid);
    events.push(action);
    assert.ok(action, `seed ${seed}: action refused at step ${step}`);
  }
  throw new Error(`seed ${seed}: duel did not end`);
}

for (let seed = 1; seed <= 300; seed += 1) {
  const { match, events } = playOut(seed);
  assert.equal(match.phase, 'over', `seed ${seed}: ended`);
  assert.ok([SIDE_PLAYER, SIDE_WARDEN].includes(match.winner));
  assert.equal(match[match.winner === SIDE_PLAYER ? SIDE_WARDEN : SIDE_PLAYER].embers, 0);
  assert.ok(match.player.embers >= 0 && match.warden.embers >= 0);
  const cards = (side) => side.hand.length + side.deck.length + side.discard.length + side.played.length;
  assert.equal(cards(match.player), 17, `seed ${seed}: player's cards are conserved`);
  assert.equal(cards(match.warden), 17, `seed ${seed}: warden's cards are conserved`);
  for (const event of events) {
    if (event?.type === 'resolve') {
      assert.equal(event.totals.player - event.totals.warden, event.difference);
      assert.ok(event.damage <= event.raw);
    }
  }
}

// Resonance: a matching element doubles the value, a mismatch does not.
{
  const match = createMatch(createRandom(7));
  match.player.hand = [{ uid: 1, kind: 'element', element: 'ember', value: 3, name: '' }];
  match.warden.hand = [{ uid: 2, kind: 'element', element: 'ember', value: 2, name: '' }];
  match.player.total = match.warden.total = 0;
  match.turn = SIDE_PLAYER;
  const first = play(match, SIDE_PLAYER, 1);
  assert.equal(first.value, 3);
  assert.equal(first.resonance, false);
  const second = play(match, SIDE_WARDEN, 2);
  assert.equal(second.value, 4, 'matching element resonates');
  assert.equal(second.resonance, true);
}

// Brace: the first side to brace stands guard, so a guarded loser takes half the difference,
// rounded up, and its ward soaks the rest first.
{
  const match = createMatch(createRandom(11));
  match.player.total = 2;
  match.warden.total = 5;
  match.player.braced = true;
  match.clash.braceFirst = SIDE_PLAYER;
  match.warden.braced = true;
  const event = resolve(match);
  assert.equal(event.raw, 3);
  assert.equal(event.halved, true, 'the first to brace is guarded');
  assert.equal(event.damage, Math.ceil(3 * DUEL.braceDamage));
}
{
  const match = createMatch(createRandom(12));
  match.player.total = 1;
  match.warden.total = 9;
  match.player.ward = DUEL.wardSoak;
  match.warden.braced = true;
  match.clash.braceFirst = SIDE_WARDEN;
  match.player.braced = true;
  const event = resolve(match);
  assert.equal(event.winner, SIDE_WARDEN);
  assert.equal(event.halved, false, 'the guard belongs to the first to brace, not the loser');
  assert.equal(event.soak, 3, 'the loser ward soaks');
  assert.equal(event.damage, 8 - DUEL.wardSoak);
}

// The Warden's brain always returns a legal action.
for (let seed = 1; seed <= 120; seed += 1) {
  const random = createRandom(seed);
  const match = createMatch(random);
  for (let step = 0; step < 600; step += 1) {
    const actor = nextActor(match);
    if (actor === null) {
      resolve(match);
      if (match.phase === 'over') break;
      continue;
    }
    if (actor === SIDE_PLAYER) {
      const held = match.player.hand;
      if (held.length === 0 || random() < 0.3) brace(match, SIDE_PLAYER);
      else play(match, SIDE_PLAYER, held[Math.floor(random() * held.length)].uid);
    } else {
      const action = chooseWardenAction(match);
      const done = action.type === 'play' ? play(match, SIDE_WARDEN, action.cardUid) : brace(match, SIDE_WARDEN);
      assert.ok(done, `seed ${seed}: Warden's ${action.type} was legal`);
    }
  }
}

console.log('engine: all checks passed');

// The staged scenes behind ?shot=title|table|victory|defeat. Each one plays the real rules
// forward with a simple Wanderer policy and the Warden's own brain, then freezes at a moment
// worth showing. A seed search inside each scene keeps it deterministic and always on-message:
// the same seed always stages the same frame, and the frame always has what it is for.

import { DUEL } from './config.js';
import { createMatch, nextActor, play, brace, resolve, cardValue, wouldResonate, SIDE_PLAYER, SIDE_WARDEN } from './engine.js';
import { chooseWardenAction } from './ai.js';
import { describe } from './log.js';
import { createRandom } from './rng.js';

/** A plain Wanderer policy: press a lead it can take, guard a clash it cannot. */
function chooseWandererAction(match) {
  const me = match.player;
  const foe = match.warden;
  const lead = me.total - foe.total;
  if (me.hand.length === 0) return { type: 'brace' };
  if (foe.braced && lead > 0) return { type: 'brace' };
  let best = null;
  for (const card of me.hand) {
    const value = cardValue(match, card) * (wouldResonate(match, card) ? DUEL.resonance : 1);
    const after = me.total + value;
    const score = value + (after > foe.total ? 2 : 0) - card.value * 0.2;
    if (best === null || score > best.score) best = { card, score, value };
  }
  if (foe.braced && lead < 0 && me.total + best.value <= foe.total) return { type: 'brace' };
  if (lead < -7) return { type: 'brace' };
  return { type: 'play', cardUid: best.card.uid };
}

/** Apply one side's chosen action, returning the engine event (or null when it was refused). */
function act(match, actor) {
  const action = actor === SIDE_PLAYER ? chooseWandererAction(match) : chooseWardenAction(match);
  if (action.type === 'play') return play(match, actor, action.cardUid);
  return brace(match, actor);
}

/** Play the current clash to its settle, collecting the log lines. */
function playClash(match, lines) {
  for (let guard = 0; guard < 300 && match.phase === 'clash'; guard += 1) {
    const actor = nextActor(match);
    if (actor === null) {
      const event = resolve(match);
      if (event) lines.push(describe(event));
      return;
    }
    const event = act(match, actor);
    if (event) lines.push(describe(event));
  }
}

/** How much a frozen frame looks like a real duel in progress. */
function tableauScore(match) {
  const lastPlayer = match.player.played.at(-1) ?? null;
  let score = 0;
  if (lastPlayer && lastPlayer.resonance) score += 6;
  if (match.player.played.length >= 2) score += 2;
  if (match.warden.played.length >= 2) score += 2;
  if (match.player.total > 0 && match.warden.total > 0) score += 2;
  if (match.player.embers !== match.warden.embers) score += 1;
  if (match.player.hand.length >= 3) score += 3;
  else if (match.player.hand.length >= 2) score += 2;
  if (match.warden.hand.length >= 2) score += 1;
  if (match.player.embers > match.warden.embers) score += 2;
  if (match.player.embers <= 3) score -= 4;
  if (match.player.total > match.warden.total) score += 2;
  return score;
}

/** The Wanderer's most photogenic card: a resonating one first, then the highest value. */
function bestPlayerCard(match) {
  let best = match.player.hand[0];
  let bestScore = -1;
  for (const card of match.player.hand) {
    const score = cardValue(match, card) + (wouldResonate(match, card) ? 6 : 0);
    if (score > bestScore) {
      best = card;
      bestScore = score;
    }
  }
  return best;
}

/** One settled clash, then a few forced plays in the next so both rows fill and hands stay in view. */
function tableScene(seed) {
  const match = createMatch(createRandom(seed));
  const lines = [];
  playClash(match, lines);
  if (match.phase !== 'clash') return null;
  for (let move = 0; move < 3; move += 1) {
    const actor = nextActor(match);
    if (actor === null || match[actor].hand.length === 0) break;
    if (actor === SIDE_PLAYER) {
      const event = play(match, SIDE_PLAYER, bestPlayerCard(match).uid);
      if (!event) break;
      lines.push(describe(event));
    } else {
      const action = chooseWardenAction(match);
      const event = action.type === 'play' ? play(match, SIDE_WARDEN, action.cardUid) : brace(match, SIDE_WARDEN);
      if (!event) break;
      lines.push(describe(event));
    }
  }
  return { match, lines, score: tableauScore(match) };
}

/** The first seed whose finished duel has `wanted` as its winner. */
function overScene(wanted, seedStart) {
  for (let seed = seedStart; seed < seedStart + 400; seed += 1) {
    const match = createMatch(createRandom(seed));
    const lines = [];
    while (match.phase === 'clash') playClash(match, lines);
    if (match.winner === wanted) return { match, lines };
  }
  return null;
}

/**
 * Stage `name` from `seed`: {match, screen, lines, stance}. The best of a few seeds is taken for
 * the table, so the frame is rich without being left to chance.
 */
export function stageShot(name, seed) {
  if (name === 'title' || !name) return { match: null, screen: 'title', lines: [], stance: '' };
  if (name === 'victory') {
    const scene = overScene(SIDE_PLAYER, seed);
    return { ...scene, screen: 'over', stance: '' };
  }
  if (name === 'defeat') {
    const scene = overScene(SIDE_WARDEN, seed);
    return { ...scene, screen: 'over', stance: '' };
  }
  let best = null;
  for (let offset = 0; offset < 24; offset += 1) {
    const scene = tableScene(seed + offset);
    if (scene !== null && (best === null || scene.score > best.score)) best = scene;
  }
  if (best === null) best = tableScene(seed) ?? { match: createMatch(createRandom(seed)), lines: [], score: 0 };
  return { match: best.match, screen: 'table', lines: best.lines, stance: 'The Warden weighs its cards.' };
}

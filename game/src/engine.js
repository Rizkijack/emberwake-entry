// The rules of Emberwake, with no drawing and no browser in them: two duelists, the clash they
// are in, resonance, damage, draws and the end of the duel. Every action returns what happened
// as a plain event object, so the page can animate and log it without the engine knowing how.

import { DUEL } from './config.js';
import { buildDeck, shuffled } from './cards.js';

export const SIDE_PLAYER = 'player';
export const SIDE_WARDEN = 'warden';

export function otherSide(side) {
  return side === SIDE_PLAYER ? SIDE_WARDEN : SIDE_PLAYER;
}

function createSide(random) {
  return {
    embers: DUEL.embers,
    hand: [],
    deck: shuffled(buildDeck(), random),
    discard: [],
    played: [], // cards laid this clash: {card, value, resonance}
    total: 0, // the clash total so far
    braced: false, // passed for the rest of this clash
    ward: 0, // damage it soaks this clash
  };
}

function draw(match, side, count) {
  const drawn = [];
  for (let index = 0; index < count; index += 1) {
    if (side.hand.length >= DUEL.handSize) break;
    if (side.deck.length === 0) {
      if (side.discard.length === 0) break;
      side.deck = shuffled(side.discard, match.random);
      side.discard = [];
    }
    drawn.push(side.deck.pop());
  }
  side.hand.push(...drawn);
  return drawn;
}

function beginClash(match) {
  for (const side of [match.player, match.warden]) {
    side.braced = false;
    side.played = [];
    side.total = 0;
    side.ward = 0;
  }
  match.clash.lastCard = null;
  match.clash.lastSide = null;
  match.clash.braceFirst = null;
  match.turn = match.clash.lead;
  match.phase = 'clash';
}

export function createMatch(random) {
  const match = {
    random,
    player: createSide(random),
    warden: createSide(random),
    clash: { number: 1, lead: SIDE_PLAYER, lastCard: null, lastSide: null },
    turn: SIDE_PLAYER,
    phase: 'clash',
    winner: null,
    log: [],
    stats: { clashes: 0, won: { player: 0, warden: 0 }, biggest: 0, resonances: 0, cardsPlayed: 0 },
  };
  draw(match, match.player, DUEL.handSize);
  draw(match, match.warden, DUEL.handSize);
  return match;
}

/** The side that acts next, or null when both have braced and the clash is ready to settle. */
export function nextActor(match) {
  if (match.phase !== 'clash') return null;
  const order = match.turn === SIDE_PLAYER ? [SIDE_PLAYER, SIDE_WARDEN] : [SIDE_WARDEN, SIDE_PLAYER];
  for (const side of order) if (!match[side].braced) return side;
  return null;
}

/** The value a card carries in this clash, before resonance: Echo copies the last card played. */
export function cardValue(match, card) {
  if (card.kind === 'echo') return match.clash.lastCard ? match.clash.lastCard.value : 1;
  return card.value;
}

/** Whether playing `card` now would resonate with the last card played. */
export function wouldResonate(match, card) {
  return card.kind === 'element' && match.clash.lastCard !== null && match.clash.lastCard.element === card.element;
}

export function play(match, side, cardUid) {
  if (match.phase !== 'clash' || nextActor(match) !== side) return null;
  const actor = match[side];
  const index = actor.hand.findIndex((held) => held.uid === cardUid);
  if (index === -1) return null;
  const [card] = actor.hand.splice(index, 1);
  const resonance = wouldResonate(match, card);
  const value = cardValue(match, card) * (resonance ? DUEL.resonance : 1);
  if (card.kind === 'ward') actor.ward += DUEL.wardSoak;
  actor.played.push({ card, value, resonance });
  actor.total += value;
  match.clash.lastCard = { element: card.kind === 'element' ? card.element : null, value, side };
  match.clash.lastSide = side;
  match.stats.cardsPlayed += 1;
  if (resonance) match.stats.resonances += 1;
  match.turn = otherSide(side);
  return { type: 'play', side, card, value, resonance, ward: card.kind === 'ward' ? DUEL.wardSoak : 0 };
}

export function brace(match, side) {
  if (match.phase !== 'clash' || nextActor(match) !== side) return null;
  match[side].braced = true;
  if (match.clash.braceFirst === null) match.clash.braceFirst = side;
  match.turn = otherSide(side);
  return { type: 'brace', side };
}

/** Settle the clash once both sides have braced: damage, then a draw and the next clash. */
export function resolve(match) {
  if (match.phase !== 'clash' || nextActor(match) !== null) return null;
  const totals = { player: match.player.total, warden: match.warden.total };
  const difference = totals.player - totals.warden;
  const winner = difference > 0 ? SIDE_PLAYER : difference < 0 ? SIDE_WARDEN : null;
  const loser = winner === null ? null : otherSide(winner);
  const raw = Math.abs(difference);
  let damage = raw;
  // The first side to brace stands guard: if the clash still goes against it, it takes half.
  const guarded = loser !== null && match.clash.braceFirst === loser;
  if (loser !== null) {
    if (guarded) damage = Math.ceil(damage * DUEL.braceDamage);
    const soak = Math.min(damage, match[loser].ward);
    damage -= soak;
    match[loser].embers = Math.max(0, match[loser].embers - damage);
  }
  match.stats.clashes += 1;
  if (winner !== null) {
    match.stats.won[winner] += 1;
    if (damage > match.stats.biggest) match.stats.biggest = damage;
  }
  const event = {
    type: 'resolve',
    clash: match.clash.number,
    totals,
    winner,
    loser,
    difference,
    raw,
    halved: guarded,
    soak: loser !== null ? Math.min(raw, match[loser].ward) : 0,
    damage,
  };
  if (match.player.embers === 0 || match.warden.embers === 0) {
    match.phase = 'over';
    match.winner = match.player.embers === 0 ? SIDE_WARDEN : SIDE_PLAYER;
    match.log.push(event);
    return { ...event, over: true, matchWinner: match.winner };
  }
  for (const side of [match.player, match.warden]) {
    for (const played of side.played) side.discard.push(played.card);
  }
  match.clash.number += 1;
  match.clash.lead = otherSide(match.clash.lead);
  beginClash(match);
  const drawn = { player: draw(match, match.player, DUEL.drawPerClash), warden: draw(match, match.warden, DUEL.drawPerClash) };
  match.log.push(event);
  return { ...event, drawn };
}

/** The embers a side has left, as a share of its start. */
export function emberShare(side) {
  return Math.max(0, side.embers) / DUEL.embers;
}

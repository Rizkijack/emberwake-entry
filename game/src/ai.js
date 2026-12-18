// The Warden's brain: given the match, it picks one action (play a card or brace) and names the
// stance it shows on the table, so its choices can be read and countered. It is a small scoring
// function, not a search: every candidate card is worth what it adds to the clash, more when it
// passes the other side's total, less the card it spends.

import { AI, DUEL } from './config.js';
import { cardValue, wouldResonate } from './engine.js';

/** What playing `card` now is worth to the Warden, and the total it would leave it on. */
function weigh(match, card) {
  const me = match.warden;
  const value = cardValue(match, card) * (wouldResonate(match, card) ? DUEL.resonance : 1);
  const after = me.total + value;
  const overtakes = after > match.player.total;
  let score = value;
  if (overtakes) score += AI.overtakeBonus * Math.min(value, after - match.player.total);
  score -= AI.cardCost * card.value;
  if (card.kind === 'ward') score += AI.wardValue;
  return { card, score, value, overtakes };
}

function bestCard(match) {
  let best = null;
  for (const card of match.warden.hand) {
    const weighed = weigh(match, card);
    if (best === null || weighed.score > best.score) best = weighed;
  }
  return best;
}

/** The action the Warden takes, with the stance to show: {type: 'play'|'brace', cardUid?, stance}. */
export function chooseWardenAction(match) {
  const me = match.warden;
  const lead = me.total - match.player.total;
  const foeDone = match.player.braced;
  const best = bestCard(match);

  if (foeDone) {
    // The Wanderer cannot answer any more: settle a win, or spend to close the gap first.
    if (lead > 0) return { type: 'brace', stance: 'settling' };
    if (best !== null && best.overtakes) return { type: 'play', cardUid: best.card.uid, stance: 'striking' };
    return { type: 'brace', stance: 'yielding' };
  }
  if (lead >= AI.braceAheadBy && (me.hand.length <= 2 || match.random() < AI.holdChance)) {
    return { type: 'brace', stance: 'holding' };
  }
  if (best !== null && (lead < 0 ? best.score > 0 : best.score > 1)) {
    return { type: 'play', cardUid: best.card.uid, stance: lead < 0 ? 'pressing' : 'weighing' };
  }
  if (lead < -AI.braceBehindBy) return { type: 'brace', stance: 'yielding' };
  return { type: 'brace', stance: 'holding' };
}

const STANCE_TEXT = {
  pressing: 'The Warden presses the clash.',
  striking: 'The Warden strikes to overtake.',
  weighing: 'The Warden weighs its cards.',
  holding: 'The Warden holds back.',
  settling: 'The Warden settles the clash.',
  yielding: 'The Warden yields the clash.',
};

export function stanceText(stance) {
  return STANCE_TEXT[stance] ?? '';
}

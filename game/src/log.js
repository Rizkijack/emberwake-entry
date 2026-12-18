// Battle-log lines: an engine event in, one short sentence out. Kept apart from the engine so
// the rules never carry display text, and apart from the page so the same lines can be tested.

import { DUEL } from './config.js';
import { cardLabel } from './cards.js';

const NAME = { player: 'Wanderer', warden: 'Warden' };

export function describe(event) {
  switch (event.type) {
    case 'play': {
      let line = `${NAME[event.side]} plays ${cardLabel(event.card)}`;
      if (event.resonance) line += ` · resonance ×${DUEL.resonance}`;
      if (event.ward) line += ` · wards ${event.ward}`;
      return line;
    }
    case 'brace':
      return `${NAME[event.side]} braces.`;
    case 'resolve': {
      const totals = `${event.totals.player}–${event.totals.warden}`;
      if (event.winner === null) return `Clash ${event.clash} settles ${totals}: a standoff.`;
      let line = `Clash ${event.clash} settles ${totals}: ${NAME[event.winner]} takes it`;
      if (event.damage > 0) line += `, ${NAME[event.loser]} loses ${event.damage}`;
      if (event.halved) line += ' (braced, halved)';
      if (event.soak > 0) line += ` (ward soaks ${event.soak})`;
      return `${line}.`;
    }
    case 'over':
      return `${NAME[event.matchWinner]} wins the duel.`;
    default:
      return '';
  }
}

// Every tuning number of Emberwake in one place: the table's fixed logical size, the duel's
// numbers, the deck's composition, the Warden's weights and the motion timings. The stage scales
// to the window, so no rule below depends on the screen size.

/** The logical table the layout is drawn for; the stage scales it to fit the window. */
export const TABLE = { width: 1280, height: 800 };

export const DUEL = {
  embers: 16, // life each side starts with
  handSize: 5, // cards held
  drawPerClash: 2, // cards drawn after each clash
  resonance: 2, // multiplier for a card matching the last card's element
  braceDamage: 0.5, // share of the difference a braced loser still takes
  wardSoak: 3, // damage a Ward card soaks
  logLines: 7, // lines kept in the battle log
};

/** Each element carries every value once, then the two court cards are added. */
export const DECK = { values: [1, 2, 3, 4, 5], echoes: 1, wards: 1 };

export const AI = {
  overtakeBonus: 1.6, // weight of actually passing the other side's total
  cardCost: 0.35, // weight of spending a card's own value
  wardValue: 1.2, // the Warden likes a ward a little more than its blank face
  braceAheadBy: 3, // it may settle a clash it leads by this much
  braceBehindBy: 7, // it gives a clash up when this far behind
  holdChance: 0.45, // chance it settles a comfortable lead
};

/** Milliseconds: dealing, a card flying to the clash, a flip, the clash settling, a hit. */
export const MOTION = { deal: 70, fly: 280, flip: 320, resolve: 650, damage: 480, sparks: 900 };

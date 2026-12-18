// The card model: what a card is, and how a duel's deck is built and shuffled. Element cards
// carry one of the three elements and a value 1..5; the two court cards are Echo (it copies the
// last card played) and Ward (it soaks damage). Nothing here touches the rules or the page.

import { DECK } from './config.js';
import { ELEMENT_ORDER } from './elements.js';

let nextUid = 1;

function card(fields) {
  return { uid: nextUid++, name: '', kind: 'element', element: null, value: 0, ...fields };
}

/** The 17 cards of one duel deck: 3 elements x values 1..5, one Echo and one Ward. */
export function buildDeck() {
  const cards = [];
  for (const element of ELEMENT_ORDER) {
    for (const value of DECK.values) cards.push(card({ kind: 'element', element, value }));
  }
  for (let index = 0; index < DECK.echoes; index += 1) cards.push(card({ kind: 'echo', name: 'Echo', value: 0 }));
  for (let index = 0; index < DECK.wards; index += 1) cards.push(card({ kind: 'ward', name: 'Ward', value: 0 }));
  return cards;
}

/** A shuffled copy (Fisher-Yates) drawn from `random`; the input is left alone. */
export function shuffled(cards, random) {
  const copy = cards.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

/** What the card reads as in a log line: "Ember 4", "Echo" or "Ward". */
export function cardLabel(card) {
  return card.kind === 'element' ? `${card.element[0].toUpperCase()}${card.element.slice(1)} ${card.value}` : card.name;
}

// Drawing the duel into the page: card faces and backs, both hands, the clash rows, the embers
// bars, the battle log and the overlay screens. Each container remembers what it showed last
// time, so only the freshly played or dealt cards carry their entry animation.

import { ELEMENTS } from './elements.js';
import { DUEL } from './config.js';

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII', 'XXIX', 'XXX'];

const COURT = {
  echo: {
    name: 'Echo',
    glyph:
      '<path d="M9.5 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z"/><path d="M14.5 6.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z" opacity=".55"/>',
  },
  ward: {
    name: 'Ward',
    glyph:
      '<path d="M12 2.5 20 6v6.2c0 4.8-3.4 8.7-8 10.3-4.6-1.6-8-5.5-8-10.3V6z"/><path d="M12 7v8" fill="none" stroke="var(--el-ink)" stroke-width="1.2" opacity=".45"/>',
  },
};

function glyphOf(card) {
  return card.kind === 'element' ? ELEMENTS[card.element].glyph : COURT[card.kind].glyph;
}

function nameOf(card) {
  return card.kind === 'element' ? ELEMENTS[card.element].name : COURT[card.kind].name;
}

function faceMarkup(card) {
  const glyph = glyphOf(card);
  const value = card.kind === 'element' ? `<b>${card.value}</b>` : '';
  const pip = (place) => `<span class="card-pip card-pip-${place}">${value}<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true">${glyph}</svg></span>`;
  return `${pip('tl')}<svg class="card-glyph" viewBox="0 0 24 24" aria-hidden="true">${glyph}</svg><span class="card-name">${nameOf(card)}</span>${pip('br')}`;
}

function describeCard(card) {
  return card.kind === 'element' ? `${nameOf(card)} ${card.value}` : `${nameOf(card)} card`;
}

/**
 * One card: a button in a hand, a plain card in the clash. `value` adds the chip shown when the
 * card is worth something other than its face (resonance, an Echo copy); `isNew` carries the
 * entry animation; `fromWarden` aims that animation from the far side of the table.
 */
export function cardNode(card, options = {}) {
  const { clash = false, hand = false, wardenHand = false, index = 0, disabled = false, isNew = false, fromWarden = false, value = null, resonant = false } = options;
  const node = document.createElement(hand ? 'button' : 'div');
  if (hand) node.type = 'button';
  node.className = 'card';
  node.classList.add(card.kind === 'element' ? `card-${card.element}` : 'card-court');
  if (clash) node.classList.add('card-clash');
  if (wardenHand) node.classList.add('card-hand-warden');
  if (isNew) {
    node.classList.add('card-land');
    if (fromWarden) node.classList.add('from-warden');
  }
  if (resonant) node.classList.add('resonated');
  if (disabled) node.disabled = true;
  node.dataset.uid = String(card.uid);
  node.style.setProperty('--i', String(index));
  node.setAttribute('aria-label', describeCard(card));
  const face = document.createElement('span');
  face.className = 'card-face';
  face.innerHTML = faceMarkup(card);
  node.append(face);
  if (value !== null && value !== card.value) {
    const chip = document.createElement('span');
    chip.className = `value-chip${resonant ? ' resonant' : ''}`;
    chip.textContent = String(value);
    node.append(chip);
  }
  return node;
}

export function cardBack(extra = '') {
  const node = document.createElement('div');
  node.className = `card card-back ${extra}`.trim();
  node.innerHTML = '<span class="card-face"><span class="back-sigil">✦</span></span>';
  return node;
}

export function createView(doc) {
  const byId = (id) => doc.getElementById(id);
  const refs = {
    stage: byId('stage'),
    table: byId('table'),
    wardenHand: byId('warden-hand'),
    playerHand: byId('player-hand'),
    wardenPlayed: byId('warden-played'),
    playerPlayed: byId('player-played'),
    playerTotal: byId('player-total'),
    wardenTotal: byId('warden-total'),
    clashLabel: byId('clash-label'),
    wardenFill: byId('warden-embers-fill'),
    playerFill: byId('player-embers-fill'),
    wardenCount: byId('warden-embers-count'),
    playerCount: byId('player-embers-count'),
    wardenStance: byId('warden-stance'),
    playerStance: byId('player-stance'),
    log: byId('log'),
    brace: byId('brace-button'),
    status: byId('status'),
    title: byId('screen-title'),
    rules: byId('screen-rules'),
    over: byId('screen-over'),
    overKicker: byId('over-kicker'),
    overTitle: byId('over-title'),
    overLine: byId('over-line'),
    overStats: byId('over-stats'),
    fan: byId('title-fan'),
  };
  const seen = new Map();
  const logLines = [];
  let scale = 1;

  /** Whether `uid` was not in `container` at its last render, so it is new this time. */
  function fresh(container, uid) {
    const before = seen.get(container);
    return before === undefined ? true : !before.has(uid);
  }

  function remember(container, uids) {
    seen.set(container, new Set(uids));
  }

  function scaleTo(width, height) {
    scale = Math.min(width / 1280, height / 800);
    refs.stage.style.transform = `translate(${(width - 1280 * scale) / 2}px, ${(height - 800 * scale) / 2}px) scale(${scale})`;
  }

  function getScale() {
    return scale;
  }

  /** The player's hand, face up, each card a button when it is the player's to act. */
  function renderPlayerHand(match, { onPlay, interactive }) {
    const container = refs.playerHand;
    const cards = match.player.hand;
    const uids = cards.map((card) => card.uid);
    container.replaceChildren();
    cards.forEach((card, index) => {
      const node = cardNode(card, { hand: true, index, disabled: !interactive, isNew: fresh(container, card.uid) });
      if (interactive) node.addEventListener('click', () => onPlay(card.uid));
      container.append(node);
    });
    remember(container, uids);
  }

  /** The Warden's hand: backs only, one per card it holds. */
  function renderWardenHand(match) {
    const container = refs.wardenHand;
    container.replaceChildren();
    match.warden.hand.forEach(() => container.append(cardBack('card-hand-warden')));
  }

  /** Both clash rows, with the running totals and the clash number. */
  function renderClash(match) {
    const rows = [
      { side: 'warden', container: refs.wardenPlayed, fromWarden: true },
      { side: 'player', container: refs.playerPlayed, fromWarden: false },
    ];
    for (const { side, container, fromWarden } of rows) {
      const played = match[side].played;
      container.replaceChildren();
      played.forEach((entry) => {
        const node = cardNode(entry.card, {
          clash: true,
          fromWarden,
          isNew: fresh(container, entry.card.uid),
          value: entry.value,
          resonant: entry.resonance,
        });
        container.append(node);
      });
      remember(container, played.map((entry) => entry.card.uid));
    }
    refs.playerTotal.textContent = String(match.player.total);
    refs.wardenTotal.textContent = String(match.warden.total);
    refs.clashLabel.textContent = `Clash ${ROMAN[match.clash.number] ?? match.clash.number}`;
  }

  /** Embers bars, counts and the brace button for the side whose turn it is. */
  function renderHud(match, { actor }) {
    for (const [side, fill, count] of [
      ['player', refs.playerFill, refs.playerCount],
      ['warden', refs.wardenFill, refs.wardenCount],
    ]) {
      const left = match[side].embers;
      fill.style.width = `${Math.max(0, (left / DUEL.embers) * 100)}%`;
      count.textContent = String(left);
    }
    const mine = actor === 'player';
    refs.brace.disabled = !mine;
    refs.brace.innerHTML = match.player.braced ? 'Braced' : mine ? 'Brace <kbd>Space</kbd>' : 'Brace';
    refs.playerStance.textContent = match.player.braced
      ? 'You stand guard.'
      : mine
        ? 'Your move.'
        : 'The Warden moves…';
    refs.playerHand.querySelectorAll('.card').forEach((node) => {
      node.disabled = !mine;
    });
  }

  function setWardenStance(text) {
    refs.wardenStance.textContent = text;
  }

  function setPlayerStance(text) {
    refs.playerStance.textContent = text;
  }

  /** Add one line to the battle log and redraw it, keeping the last few. */
  function pushLog(text) {
    logLines.push(text);
    if (logLines.length > DUEL.logLines) logLines.splice(0, logLines.length - DUEL.logLines);
    refs.log.replaceChildren();
    for (const line of logLines.slice().reverse()) {
      const entry = doc.createElement('p');
      entry.className = 'log-line';
      entry.textContent = line;
      refs.log.append(entry);
    }
  }

  function clearLog() {
    logLines.length = 0;
    refs.log.replaceChildren();
  }

  function announce(text) {
    refs.status.textContent = text;
  }

  function showScreen(name) {
    refs.title.classList.toggle('hidden', name !== 'title');
    refs.rules.classList.toggle('hidden', name !== 'rules');
    refs.over.classList.toggle('hidden', name !== 'over');
  }

  /** The end screen: who won, a line for it, and the duel's numbers. */
  function showOver(match) {
    const won = match.winner === 'player';
    refs.overKicker.textContent = won ? 'The Warden yields' : 'Your embers fade';
    refs.overTitle.textContent = won ? 'Victory' : 'Defeat';
    refs.overTitle.className = `over-title ${won ? 'win' : 'loss'}`;
    refs.overLine.textContent = won
      ? 'The Ashen Court falls quiet, and the Wanderer keeps the last ember.'
      : 'The Warden gathers your embers and the court goes dark. Rise and duel again.';
    const stats = [
      ['Clashes', String(match.stats.clashes)],
      ['Won', `${match.stats.won.player}`],
      ['Biggest hit', `${match.stats.biggest}`],
      ['Resonances', String(match.stats.resonances)],
      ['Cards played', String(match.stats.cardsPlayed)],
      ['Embers left', String(match.player.embers)],
    ];
    refs.overStats.replaceChildren();
    for (const [label, value] of stats) {
      const cell = doc.createElement('div');
      const term = doc.createElement('dt');
      term.textContent = label;
      const detail = doc.createElement('dd');
      detail.textContent = value;
      cell.append(term, detail);
      refs.overStats.append(cell);
    }
    showScreen('over');
  }

  /** Three cards fanned behind the title. */
  function renderTitleFan() {
    refs.fan.replaceChildren();
    const fan = [{ kind: 'element', element: 'thorn', value: 4, uid: 1 }, { kind: 'element', element: 'ember', value: 5, uid: 2 }, { kind: 'element', element: 'tide', value: 3, uid: 3 }];
    fan.forEach((card, index) => {
      const node = cardNode(card, { index });
      node.classList.add('card-fan');
      node.style.transform = `rotate(${(index - 1) * 9}deg) translateY(${Math.abs(index - 1) * 10}px)`;
      node.style.zIndex = String(3 - Math.abs(index - 1));
      refs.fan.append(node);
    });
  }

  return {
    refs,
    scaleTo,
    getScale,
    renderPlayerHand,
    renderWardenHand,
    renderClash,
    renderHud,
    setWardenStance,
    setPlayerStance,
    pushLog,
    clearLog,
    announce,
    showScreen,
    showOver,
    renderTitleFan,
  };
}

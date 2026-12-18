// Boot and the beat of a duel: the title, the table, the Warden's turns and the end screen.
// ?shot=title|table|victory|defeat stages a scene for a screenshot instead of a live duel.

import { MOTION } from './config.js';
import { createMatch, nextActor, play, brace, resolve } from './engine.js';
import { chooseWardenAction, stanceText } from './ai.js';
import { describe } from './log.js';
import { createRandom } from './rng.js';
import { createView } from './render.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { sparkBurst, floatDamage, shakeTable, verdict, wait } from './animate.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
let seed = Number.isInteger(seedParam) ? seedParam : Date.now() >>> 0;

const view = createView(document);
const audio = createAudio();
const R = view.refs;

let match = null;
let busy = false;
let screen = 'title';
let previousScreen = 'title';

/** Redraw everything the match decides, for the side whose turn it is. */
function refresh() {
  const actor = nextActor(match);
  view.renderPlayerHand(match, { onPlay: playerPlay, interactive: actor === 'player' && !busy });
  view.renderWardenHand(match);
  view.renderClash(match);
  view.renderHud(match, { actor });
}

/** The sound and the flourish of one event; call after the redraw so the new card is in place. */
function flourish(event) {
  if (event.type === 'play') {
    audio.card();
    if (event.resonance) {
      audio.resonance();
      verdict(R.table, 'Resonance');
      sparkBurst((event.side === 'player' ? R.playerPlayed : R.wardenPlayed).lastElementChild, 14);
    }
  } else if (event.type === 'brace') {
    audio.brace();
  }
}

/** Settle the clash on the table: keep the final totals up, show the hit, then sweep. */
async function settleClash() {
  await wait(420);
  const event = resolve(match);
  if (!event) return;
  view.pushLog(describe(event));
  view.renderHud(match, { actor: nextActor(match) });
  if (event.winner === null) {
    verdict(R.table, 'Standoff');
  } else {
    audio.hit();
    shakeTable(R.table);
    if (event.damage > 0) floatDamage(event.loser === 'player' ? R.playerCount : R.wardenCount, `-${event.damage}`);
    verdict(R.table, event.winner === 'player' ? 'Clash won' : 'Clash lost');
  }
  await wait(1150);
  refresh();
  if (match.phase === 'over') endMatch();
}

/** Let the Warden take its turns, then settle the clash once both have braced. */
async function settle() {
  for (let guard = 0; guard < 100; guard += 1) {
    if (match.phase !== 'clash') return;
    const actor = nextActor(match);
    if (actor === null) {
      await settleClash();
      if (match.phase === 'over') return;
      continue;
    }
    if (actor !== 'warden') return;
    await wait(520);
    const action = chooseWardenAction(match);
    view.setWardenStance(stanceText(action.stance));
    const event = action.type === 'play' ? play(match, 'warden', action.cardUid) : brace(match, 'warden');
    if (!event) return;
    refresh();
    flourish(event);
    await wait(MOTION.fly);
  }
}

/** One of the Wanderer's actions, then everything that follows from it. */
async function playerAct(take) {
  if (busy || screen !== 'table' || match === null || nextActor(match) !== 'player') return;
  busy = true;
  const event = take();
  if (event) {
    refresh();
    flourish(event);
    await wait(MOTION.fly);
    await settle();
  }
  busy = false;
  if (match.phase === 'clash') refresh();
}

function playerPlay(uid) {
  playerAct(() => play(match, 'player', uid));
}

function playerBrace() {
  playerAct(() => brace(match, 'player'));
}

function endMatch() {
  screen = 'over';
  view.showOver(match);
  if (match.winner === 'player') audio.win();
  else audio.lose();
}

function newMatch() {
  match = createMatch(createRandom(seed));
  seed = (seed * 1664525 + 1013904223) >>> 0;
  busy = false;
  screen = 'table';
  view.clearLog();
  view.showScreen('table');
  view.setWardenStance('The Warden watches.');
  refresh();
  view.pushLog('The court opens: twenty embers a side.');
}

function openRules() {
  previousScreen = screen;
  screen = 'rules';
  view.showScreen('rules');
}

function closeRules() {
  screen = previousScreen;
  view.showScreen(screen === 'table' ? 'table' : 'title');
}

createInput({
  onNumber(index) {
    if (screen !== 'table' || match === null) return;
    const card = match.player.hand[index];
    if (card) playerPlay(card.uid);
  },
  onBrace() {
    if (screen === 'title' || screen === 'over') newMatch();
    else if (screen === 'table') playerBrace();
  },
  onConfirm() {
    if (screen === 'title' || screen === 'over') newMatch();
  },
  onRules() {
    if (screen === 'rules') closeRules();
    else if (screen === 'table' || screen === 'title') openRules();
  },
});

document.getElementById('start-button').addEventListener('click', () => newMatch());
document.getElementById('again-button').addEventListener('click', () => newMatch());
document.getElementById('brace-button').addEventListener('click', () => playerBrace());
document.getElementById('rules-button').addEventListener('click', () => openRules());
document.getElementById('title-rules-button').addEventListener('click', () => openRules());
document.getElementById('rules-close-button').addEventListener('click', () => closeRules());

/** A staged screenshot frame: draw the scene, and once it has painted twice, say it is ready. */
function runShot() {
  const scene = stageShot(shot, seed);
  if (scene.screen === 'title') {
    view.renderTitleFan();
    view.showScreen('title');
  } else {
    match = scene.match;
    view.showScreen('table');
    refresh();
    for (const line of scene.lines) view.pushLog(line);
    if (scene.stance) view.setWardenStance(scene.stance);
    if (scene.screen === 'over') {
      screen = 'over';
      view.showOver(match);
    }
  }
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__shotReady = true; }));
}

view.scaleTo(window.innerWidth, window.innerHeight);
window.addEventListener('resize', () => view.scaleTo(window.innerWidth, window.innerHeight));

if (shot) {
  runShot();
} else {
  view.renderTitleFan();
  view.showScreen('title');
  screen = 'title';
}

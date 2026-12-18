// The table's motion and its effects: sparks off a won card, a damage number floating off an
// embers count, a shaken table, a verdict banner. Every helper cleans up after itself when its
// animation ends, so nothing piles up in the page.

function animateOnce(node, className, done) {
  node.classList.add(className);
  node.addEventListener('animationend', () => {
    node.classList.remove(className);
    if (done) done();
  }, { once: true });
}

/** A burst of embers from the centre of `host` (a played card). */
export function sparkBurst(host, count = 12, color = '#ffcf7a') {
  if (!host) return;
  for (let index = 0; index < count; index += 1) {
    const spark = document.createElement('span');
    spark.className = 'spark';
    const angle = Math.random() * Math.PI * 2;
    const reach = 26 + Math.random() * 46;
    spark.style.setProperty('--dx', `${Math.cos(angle) * reach}px`);
    spark.style.setProperty('--dy', `${Math.sin(angle) * reach - 14}px`);
    spark.style.setProperty('--spark-life', `${620 + Math.random() * 420}ms`);
    spark.style.setProperty('--spark-color', color);
    host.append(spark);
    spark.addEventListener('animationend', () => spark.remove(), { once: true });
  }
}

/** "-4" rising off `host`, red for a hit taken, green for a gain. */
export function floatDamage(host, text, kind = 'hurt') {
  if (!host) return;
  const node = document.createElement('span');
  node.className = `float-damage ${kind}`;
  node.textContent = text;
  host.append(node);
  node.addEventListener('animationend', () => node.remove(), { once: true });
}

/** The whole table flinches. */
export function shakeTable(table) {
  if (!table) return;
  animateOnce(table, 'shake');
}

/** A word across the table (RESONANCE, STANDOFF, CLASH WON...) that fades itself out. */
export function verdict(host, text) {
  if (!host) return;
  const node = document.createElement('span');
  node.className = 'verdict';
  node.textContent = text;
  host.append(node);
  node.addEventListener('animationend', () => node.remove(), { once: true });
}

/** Wait `ms`, as a promise, for the page's own pacing between table beats. */
export function wait(ms) {
  return new Promise((done) => setTimeout(done, ms));
}

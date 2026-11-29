// Shishupaal the golden retriever. app.css animates his states (idle, speaking, listening,
// thinking, happy, sleeping); this module adds the small things that make him feel alive:
// - his eyes and head follow the child's finger
// - tapping him is a "boop": he squishes, wags and sends up hearts (and wakes up if asleep)
// - he bounces in whenever a screen opens
// - when idle he glances around and twitches an ear now and then

const LOOK_PX = 2.6;     // how far the eyes move inside the eye (svg units)
const TURN_DEG = 6;      // how far the head turns toward the finger
const LOOK_HOLD_MS = 2500;

let lastPointer = 0;

const activeDogs = () => [...document.querySelectorAll('.screen.active .shishupaal')];

/** Put a Shishupaal into every .shishupaal-slot and start the "alive" layer. */
export function mountMascots() {
  const tpl = document.querySelector('#shishupaal-tpl');
  for (const slot of document.querySelectorAll('.shishupaal-slot')) {
    slot.appendChild(tpl.content.cloneNode(true));
    slot.addEventListener('pointerdown', () => boop(slot));
  }
  const follow = (e) => { lastPointer = performance.now(); lookAt(e.clientX, e.clientY); };
  document.addEventListener('pointermove', follow, { passive: true });
  document.addEventListener('pointerdown', follow, { passive: true });
  setInterval(fidget, 2200);
}

/** Set a state on every Shishupaal inside `root` (an element or selector). */
export function setMood(root, state) {
  const el = typeof root === 'string' ? document.querySelector(root) : root;
  el?.querySelectorAll('.shishupaal').forEach((g) => g.setAttribute('class', `shishupaal ${state}`));
}

/** Bounce-in entrance for the Shishupaals on a screen that just opened. */
export function enter(screenEl) {
  screenEl.querySelectorAll('.shishupaal-slot').forEach((slot) => {
    slot.classList.remove('enter');
    void slot.offsetWidth; // restart the animation
    slot.classList.add('enter');
    setTimeout(() => slot.classList.remove('enter'), 800);
  });
}

/** A quick reaction (ear twitch + extra wag) without changing his state. */
export function perk(root) {
  const el = typeof root === 'string' ? document.querySelector(root) : root;
  el?.querySelectorAll('.shishupaal').forEach((g) => flash(g, Math.random() < 0.5 ? 'twitch' : 'twitch-r', 450));
}

function lookAt(x, y) {
  for (const g of activeDogs()) {
    const r = g.getBoundingClientRect();
    if (!r.width) continue;
    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.28; // eyes sit about a quarter of the way down
    const dx = x - cx;
    const dy = y - cy;
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, d / (r.width * 0.9));
    setLook(g, (dx / d) * LOOK_PX * k, (dy / d) * LOOK_PX * k, Math.max(-1, Math.min(1, dx / (r.width * 2))) * TURN_DEG);
  }
}

function setLook(g, lx, ly, turn) {
  g.style.setProperty('--lx', `${lx.toFixed(2)}px`);
  g.style.setProperty('--ly', `${ly.toFixed(2)}px`);
  g.style.setProperty('--turn', `${turn.toFixed(2)}deg`);
}

function flash(g, cls, ms) {
  g.classList.add(cls);
  setTimeout(() => g.classList.remove(cls), ms);
}

function boop(slot) {
  slot.classList.remove('boop');
  void slot.offsetWidth;
  slot.classList.add('boop');
  setTimeout(() => slot.classList.remove('boop'), 600);

  for (let i = 0; i < 3; i++) {
    const h = document.createElement('span');
    h.className = 'heart';
    h.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-heart"/></svg>';
    h.style.color = ['#ffca28', '#ff9800', '#f44336'][i];
    h.style.setProperty('--dx', `${(i - 1) * 26 + (Math.random() * 12 - 6)}px`);
    h.style.animationDelay = `${i * 0.12}s`;
    slot.appendChild(h);
    setTimeout(() => h.remove(), 1500);
  }

  // A sleeping Shishupaal wakes up happy for a moment, then dozes off again.
  const g = slot.querySelector('.shishupaal');
  if (g?.classList.contains('sleeping')) {
    g.setAttribute('class', 'shishupaal happy');
    setTimeout(() => { if (g.classList.contains('happy')) g.setAttribute('class', 'shishupaal sleeping'); }, 1800);
  } else if (g?.classList.contains('idle')) {
    flash(g, 'twitch', 450);
  }
}

// Idle life: glance somewhere, look back, twitch an ear. Never while the child is touching.
function fidget() {
  if (performance.now() - lastPointer < LOOK_HOLD_MS) return;
  for (const g of activeDogs()) {
    if (!g.classList.contains('idle')) { setLook(g, 0, 0, 0); continue; }
    const roll = Math.random();
    if (roll < 0.35) {
      const a = Math.random() * Math.PI * 2;
      setLook(g, Math.cos(a) * LOOK_PX, Math.sin(a) * LOOK_PX * 0.6, Math.cos(a) * TURN_DEG * 0.6);
    } else if (roll < 0.6) {
      setLook(g, 0, 0, 0);
    } else if (roll < 0.75) {
      flash(g, Math.random() < 0.5 ? 'twitch' : 'twitch-r', 450);
    }
  }
}

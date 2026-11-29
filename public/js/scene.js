// The illustration area: a painted backdrop per place plus the story's characters as emoji.
const DECOR = {
  jungle: ['🌳', '🌴', '🌿', '🍃'],
  sky: ['☁️', '☁️', '🌤️'],
  sea: ['🌊', '🐚', '🫧'],
  village: ['🏡', '🌾', '🌻'],
  space: ['🪐', '⭐', '✨', '🌙'],
  home: ['🏠', '🪴', '🧸'],
  mountain: ['⛰️', '🏔️', '🌲'],
  garden: ['🌸', '🌼', '🌷', '🦋'],
  desert: ['🌵', '🐪', '☀️'],
  snow: ['❄️', '⛄', '🌨️'],
  river: ['🌊', '🪷', '🐸'],
  night: ['🌙', '⭐', '✨'],
  rainbow: ['🌈', '☁️', '✨'],
  school: ['🏫', '📚', '✏️'],
  city: ['🏙️', '🚌', '🌳'],
};

const SLOTS = [
  { left: 50, bottom: 22, size: 1.0 },
  { left: 24, bottom: 34, size: 0.7 },
  { left: 76, bottom: 30, size: 0.75 },
  { left: 62, bottom: 52, size: 0.6 },
];
const DECOR_SLOTS = [
  { left: 8, top: 14 }, { left: 86, top: 10 }, { left: 14, top: 62 }, { left: 88, top: 58 },
];

export function renderScene(el, scene, { animate = true } = {}) {
  if (!el || !scene) return;
  const place = DECOR[scene.place] ? scene.place : 'jungle';
  const key = `${place}|${scene.emojis.join('')}|${scene.mood}`;
  if (el.dataset.key === key) return;
  el.dataset.key = key;

  const layer = document.createElement('div');
  layer.className = `scene-layer place-${place} mood-${scene.mood || 'happy'}`;
  DECOR[place].forEach((d, i) => {
    const s = document.createElement('span');
    s.className = 'decor';
    s.textContent = d;
    Object.assign(s.style, { left: DECOR_SLOTS[i % 4].left + '%', top: DECOR_SLOTS[i % 4].top + '%', animationDelay: `${i * 0.7}s` });
    layer.appendChild(s);
  });
  (scene.emojis || []).slice(0, 4).forEach((e, i) => {
    const s = document.createElement('span');
    s.className = 'actor';
    s.textContent = e;
    const slot = SLOTS[i];
    Object.assign(s.style, { left: slot.left + '%', bottom: slot.bottom + '%', fontSize: `calc(var(--actor) * ${slot.size})`, animationDelay: `${i * 0.4}s` });
    layer.appendChild(s);
  });

  const old = [...el.querySelectorAll('.scene-layer')];
  el.appendChild(layer);
  if (animate) requestAnimationFrame(() => layer.classList.add('in'));
  else layer.classList.add('in');
  old.forEach((o) => { o.classList.remove('in'); setTimeout(() => o.remove(), 700); });
}

export const placeColors = {
  jungle: ['#43a047', '#a5d6a7'], sky: ['#42a5f5', '#bbdefb'], sea: ['#0288d1', '#80deea'], village: ['#f9a825', '#fff59d'],
  space: ['#311b92', '#7e57c2'], home: ['#ef6c00', '#ffcc80'], mountain: ['#5d4037', '#bcaaa4'], garden: ['#ec407a', '#f8bbd0'],
  desert: ['#ef8f00', '#ffe0b2'], snow: ['#4fc3f7', '#e1f5fe'], river: ['#00897b', '#b2dfdb'], night: ['#1a237e', '#5c6bc0'],
  rainbow: ['#ab47bc', '#ffcdd2'], school: ['#c62828', '#ffcdd2'], city: ['#546e7a', '#cfd8dc'],
};

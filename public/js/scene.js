// The illustration area: a flat, matte paper-cut backdrop per place, with the story's
// characters (cast.js) standing in front. Stories saved before the cast existed carry
// scene.emojis instead; those still show as emoji.
import { castSvg } from './cast.js';

const W = 400, H = 300;
const hills = (y, c, amp = 18) => `<path d="M0 ${y} Q${W * 0.25} ${y - amp} ${W * 0.5} ${y} T${W} ${y} V${H} H0 Z" fill="${c}"/>`;
const ground = (y, c) => `<path d="M0 ${y} Q${W / 2} ${y - 22} ${W} ${y} V${H} H0 Z" fill="${c}"/>`;
const cloud = (x, y, s = 1, c = '#fbf8f2') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><ellipse cx="0" cy="0" rx="26" ry="12"/><circle cx="-8" cy="-8" r="12"/><circle cx="10" cy="-10" r="14"/></g>`;
const tree = (x, y, s = 1, c = '#4caf55') => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-4" y="-6" width="8" height="26" rx="2" fill="#8b6a4c"/><circle cx="0" cy="-22" r="22" fill="${c}"/></g>`;
const pine = (x, y, s = 1, c = '#3f9c4a') => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="0" width="6" height="14" fill="#7a5c42"/><path d="M0 -44 L22 2 H-22 Z" fill="${c}"/></g>`;
const star = (x, y, r = 3, c = '#f1dc95') => `<path d="M${x} ${y - r * 2} L${x + r * 0.6} ${y - r * 0.6} L${x + r * 2} ${y} L${x + r * 0.6} ${y + r * 0.6} L${x} ${y + r * 2} L${x - r * 0.6} ${y + r * 0.6} L${x - r * 2} ${y} L${x - r * 0.6} ${y - r * 0.6} Z" fill="${c}"/>`;
const flower = (x, y, c = '#e48ba6') => `<g transform="translate(${x} ${y})"><path d="M0 0 v14" stroke="#4caf55" stroke-width="2"/><circle cx="-4" cy="-2" r="4" fill="${c}"/><circle cx="4" cy="-2" r="4" fill="${c}"/><circle cx="0" cy="-6" r="4" fill="${c}"/><circle cx="0" cy="2" r="4" fill="${c}"/><circle cx="0" cy="-2" r="3" fill="#eebe55"/></g>`;
const waves = (y, c) => [0, 1, 2].map((i) => `<path d="M${-20 + i * 30} ${y + i * 16} q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`).join('');

// Each place: sky colour, then the painted layers.
const PLACES = {
  jungle: ['#c9ecfb', hills(170, '#9fdc7c', 26) + tree(40, 150, 1.4, '#5cbf63') + pine(350, 160, 1.6) + tree(300, 168, 1.1, '#5cbf63') + ground(220, '#7dcc5e')],
  sky: ['#a9dcf7', cloud(70, 60, 1.3) + cloud(320, 90, 1.6) + cloud(200, 40, 0.9) + cloud(120, 160, 1.1) + ground(250, '#eef4f6')],
  sea: ['#c9ecfb', `<circle cx="330" cy="60" r="24" fill="#ffc94a"/>` + `<rect x="0" y="130" width="${W}" height="${H}" fill="#4fb3e8"/>` + waves(150, '#c9ecfb') + ground(240, '#f6dc9a')],
  village: ['#ffe9b8', `<circle cx="320" cy="60" r="22" fill="#ffb627"/>` + hills(170, '#c6e27e', 20) + `<g transform="translate(70 150)"><rect x="-22" y="-20" width="44" height="30" fill="#e8b98a"/><path d="M-30 -18 L0 -42 L30 -18 Z" fill="#b5674a"/></g>` + tree(340, 170, 1, '#5cbf63') + ground(220, '#a9d98b')],
  space: ['#2d2a66', [[40, 40], [120, 80], [210, 30], [300, 70], [360, 30], [80, 150], [250, 130], [370, 160], [160, 180]].map(([x, y], i) => star(x, y, i % 3 ? 2 : 3.4)).join('') + `<g transform="translate(320 120)"><circle r="26" fill="#c98f6a"/><ellipse rx="44" ry="9" fill="none" stroke="#e8c49a" stroke-width="4" transform="rotate(-18)"/></g>` + ground(240, '#6a5cc4')],
  home: ['#f1dcc6', `<rect x="250" y="40" width="90" height="80" rx="6" fill="#cfe5ec" stroke="#e4c3a0" stroke-width="8"/><path d="M295 40 v80 M250 80 h90" stroke="#e4c3a0" stroke-width="5"/>` + `<rect x="40" y="70" width="70" height="50" rx="4" fill="#c97b4a"/><rect x="48" y="78" width="54" height="10" fill="#e8a86b"/>` + `<rect x="0" y="210" width="${W}" height="${H}" fill="#d6ad80"/><ellipse cx="200" cy="250" rx="140" ry="24" fill="#ff7a59" opacity=".6"/>`],
  mountain: ['#c9ecfb', `<path d="M-20 220 L90 70 L200 220 Z" fill="#9aa6b0"/><path d="M90 70 L66 104 L80 98 L92 110 L104 98 L114 104 Z" fill="#fbf8f2"/><path d="M140 220 L280 50 L420 220 Z" fill="#8794a0"/><path d="M280 50 L252 86 L268 80 L282 92 L296 80 L308 86 Z" fill="#fbf8f2"/>` + pine(50, 210, 1) + pine(360, 214, 1.2) + ground(230, '#8bcb74')],
  garden: ['#ffe0ea', cloud(300, 60, 1) + hills(190, '#a9dc7c', 14) + flower(40, 200) + flower(80, 214, '#eebe55') + flower(330, 206, '#c59be0') + flower(370, 216) + ground(232, '#8bcb74')],
  desert: ['#ffe7b3', `<circle cx="80" cy="60" r="26" fill="#ffb627"/>` + hills(180, '#f5c56e', 30) + `<g transform="translate(340 190)" fill="#5cbf63"><rect x="-6" y="-50" width="12" height="54" rx="6"/><rect x="-22" y="-34" width="8" height="22" rx="4"/><rect x="-22" y="-16" width="20" height="7" rx="3"/><rect x="14" y="-40" width="8" height="20" rx="4"/><rect x="4" y="-24" width="18" height="7" rx="3"/></g>` + ground(230, '#eeb354')],
  snow: ['#dde8ef', [[40, 50], [140, 30], [260, 60], [350, 40], [90, 120], [300, 130]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#fbf8f2"/>`).join('') + pine(60, 200, 1.2, '#6b9c84') + pine(340, 196, 1.4, '#6b9c84') + hills(200, '#f2f4f2', 20) + ground(232, '#fbf8f2')],
  river: ['#c9ecfb', hills(160, '#a9dc7c', 18) + tree(340, 160, 1, '#5cbf63') + `<path d="M0 200 Q200 170 ${W} 200 V250 Q200 220 0 250 Z" fill="#4fb3e8"/>` + waves(210, '#c9ecfb') + ground(262, '#8bcb74')],
  night: ['#33397a', `<circle cx="320" cy="64" r="26" fill="#f1dc95"/><circle cx="332" cy="56" r="24" fill="#33397a"/>` + [[50, 40], [130, 70], [210, 30], [260, 100], [90, 120], [370, 140]].map(([x, y], i) => star(x, y, i % 2 ? 2 : 3)).join('') + hills(200, '#2b3058', 22) + ground(240, '#232849')],
  rainbow: ['#fde6f1', ['#ff7a59', '#ffb627', '#5cbf63', '#4fb3e8', '#a77bf0'].map((c, i) => `<path d="M${60 + i * 12} 220 A${140 - i * 12} ${140 - i * 12} 0 0 1 ${340 - i * 12} 220" fill="none" stroke="${c}" stroke-width="12" opacity=".9"/>`).join('') + cloud(70, 210, 1.2) + cloud(330, 210, 1.2) + ground(240, '#8bcb74')],
  school: ['#ffe9b8', `<rect x="90" y="40" width="220" height="110" rx="6" fill="#4f6b5a" stroke="#a87b52" stroke-width="8"/><path d="M120 80 q20 -16 40 0 M190 90 h50 M120 116 h80" stroke="#e9efe6" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>` + `<rect x="0" y="210" width="${W}" height="${H}" fill="#c9a27a"/>`],
  city: ['#dfe5e8', `<g fill="#b4c0c7"><rect x="20" y="90" width="50" height="140"/><rect x="150" y="60" width="60" height="170"/><rect x="300" y="100" width="60" height="130"/></g><g fill="#9aa8b1"><rect x="80" y="120" width="50" height="110"/><rect x="230" y="80" width="50" height="150"/></g>` + [...Array(12)].map((_, i) => `<rect x="${30 + (i % 6) * 54 + (i % 2) * 6}" y="${110 + Math.floor(i / 6) * 40}" width="10" height="12" fill="#f2dc8c" opacity=".8"/>`).join('') + ground(236, '#9aa8b1')],
};

// Where the characters stand (hero in the middle, front).
const SLOTS = [
  { left: 50, bottom: 6, size: 1.0, z: 4 },
  { left: 22, bottom: 14, size: 0.72, z: 3 },
  { left: 78, bottom: 12, size: 0.76, z: 3 },
  { left: 64, bottom: 40, size: 0.56, z: 2 },
];

export function backdropSvg(place) {
  const [sky, layers] = PLACES[place] || PLACES.jungle;
  return `<svg class="backdrop" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="${W}" height="${H}" fill="${sky}"/>${layers}</svg>`;
}

export function renderScene(el, scene, { animate = true } = {}) {
  if (!el || !scene) return;
  const place = PLACES[scene.place] ? scene.place : 'jungle';
  const who = scene.cast || scene.emojis || [];
  const key = `${place}|${who.join(',')}|${scene.mood}`;
  if (el.dataset.key === key) return;
  el.dataset.key = key;

  const layer = document.createElement('div');
  layer.className = `scene-layer place-${place} mood-${scene.mood || 'happy'}`;
  layer.innerHTML = backdropSvg(place);
  who.slice(0, 4).forEach((id, i) => {
    const s = document.createElement('span');
    s.className = 'actor';
    const svg = castSvg(id);
    if (svg) s.innerHTML = svg;
    else { s.textContent = id; s.classList.add('emoji'); } // stories saved before the cast
    const slot = SLOTS[i];
    Object.assign(s.style, { left: slot.left + '%', bottom: slot.bottom + '%', '--size': slot.size, zIndex: slot.z, animationDelay: `${i * 0.4}s` });
    layer.appendChild(s);
  });

  const old = [...el.querySelectorAll('.scene-layer')];
  el.appendChild(layer);
  if (animate) requestAnimationFrame(() => layer.classList.add('in'));
  else layer.classList.add('in');
  old.forEach((o) => { o.classList.remove('in'); setTimeout(() => o.remove(), 700); });
}

// Library card colours per place.
export const placeColors = {
  jungle: ['#6f9f6a', '#9fdc7c'], sky: ['#6f9fbd', '#a9dcf7'], sea: ['#5f93b0', '#a8cfe0'], village: ['#c9a04f', '#ecdcae'],
  space: ['#4a4478', '#7d74a8'], home: ['#c98a5a', '#ecd0b2'], mountain: ['#7d8894', '#c4ccd3'], garden: ['#c97c93', '#efcfd6'],
  desert: ['#c99355', '#efd6ae'], snow: ['#7fa6bd', '#dde8ef'], river: ['#5c9a96', '#b9dcd6'], night: ['#3b4170', '#6a6fa0'],
  rainbow: ['#9b7fc0', '#e6cfe2'], school: ['#a8584a', '#ecc9bc'], city: ['#6f7f8a', '#c4ccd1'],
};

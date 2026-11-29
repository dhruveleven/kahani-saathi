// The story's characters, drawn as flat, matte, paper-cut style illustrations (original art).
// Each one is an SVG in a 100x100 box standing on y≈96. The ids match CAST in server/story.js.

const INK = '#3a2f28';

// Shared face parts, so everyone looks like they belong in the same book.
const eye = (x, y, r = 4.2) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r * 0.82}" ry="${r}" fill="${INK}"/><circle cx="${x + r * 0.3}" cy="${y - r * 0.4}" r="${r * 0.34}" fill="#fff"/>`;
const eyes = (x1, x2, y, r) => eye(x1, y, r) + eye(x2, y, r);
const smile = (x, y, w = 6) => `<path d="M${x - w} ${y} Q${x} ${y + w * 0.9} ${x + w} ${y}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
const cheeks = (x1, x2, y, r = 3.4) => `<circle cx="${x1}" cy="${y}" r="${r}" fill="#e88a7a" opacity=".45"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#e88a7a" opacity=".45"/>`;
const face = (cx, cy, s = 1) => eyes(cx - 7 * s, cx + 7 * s, cy, 4 * s) + cheeks(cx - 12 * s, cx + 12 * s, cy + 6 * s, 3 * s) + smile(cx, cy + 6 * s, 4.5 * s);

const D = {
  elephant: `
    <path d="M24 92 V74 h14 v18 Z M62 92 V74 h14 v18 Z" fill="#7f8b97"/>
    <ellipse cx="52" cy="66" rx="32" ry="22" fill="#97a3af"/>
    <path d="M76 62 q14 2 12 14" fill="none" stroke="#7f8b97" stroke-width="3" stroke-linecap="round"/>
    <path d="M32 92 V76 h14 v16 Z M52 92 V76 h14 v16 Z" fill="#97a3af"/>
    <ellipse cx="18" cy="44" rx="15" ry="18" fill="#7f8b97"/><ellipse cx="19" cy="45" rx="9" ry="12" fill="#e3a49a"/>
    <circle cx="34" cy="44" r="19" fill="#97a3af"/>
    <path d="M24 54 q-6 16 4 26 q6 4 9 -1 q-6 -6 -2 -22 Z" fill="#97a3af"/>
    ${eye(38, 40, 3.8)}${cheeks(44, 44, 50, 3)}
    <path d="M36 52 q4 3 8 1" fill="none" stroke="#f4efe6" stroke-width="3.5" stroke-linecap="round"/>`,

  lion: `
    <path d="M30 92 V72 h12 v20 Z M58 92 V72 h12 v20 Z" fill="#d79a3e"/>
    <ellipse cx="50" cy="72" rx="24" ry="16" fill="#e6b356"/>
    <path d="M74 70 q14 -2 12 -16" fill="none" stroke="#d79a3e" stroke-width="3" stroke-linecap="round"/><circle cx="86" cy="52" r="4" fill="#b8692c"/>
    <circle cx="50" cy="40" r="27" fill="#b8692c"/>
    <path d="M50 13 l5 6 l7 -4 l1 8 l8 -1 l-2 8 l7 3 l-5 6" fill="#b8692c"/>
    <circle cx="50" cy="42" r="19" fill="#e6b356"/>
    <circle cx="36" cy="26" r="5" fill="#e6b356"/><circle cx="64" cy="26" r="5" fill="#e6b356"/>
    ${eyes(43, 57, 39, 3.8)}${cheeks(37, 63, 47)}
    <ellipse cx="50" cy="48" rx="8" ry="6" fill="#f4dcae"/><path d="M47 45 h6 l-3 3 Z" fill="${INK}"/>${smile(50, 50, 3.5)}`,

  tiger: `
    <path d="M30 92 V72 h12 v20 Z M58 92 V72 h12 v20 Z" fill="#df8a36"/>
    <ellipse cx="50" cy="72" rx="24" ry="16" fill="#ee9d46"/>
    <path d="M42 60 v10 M52 58 v12 M62 60 v10" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <path d="M74 70 q16 0 12 -18" fill="none" stroke="#ee9d46" stroke-width="5" stroke-linecap="round"/>
    <circle cx="33" cy="24" r="7" fill="#ee9d46"/><circle cx="67" cy="24" r="7" fill="#ee9d46"/><circle cx="33" cy="24" r="3.5" fill="#f4dcae"/><circle cx="67" cy="24" r="3.5" fill="#f4dcae"/>
    <circle cx="50" cy="40" r="20" fill="#ee9d46"/>
    <path d="M50 21 v7 M43 22 l2 6 M57 22 l-2 6 M31 38 h6 M63 38 h6" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="50" cy="48" rx="10" ry="7" fill="#f6ead6"/>
    ${eyes(43, 57, 38, 3.8)}<path d="M47 45 h6 l-3 3 Z" fill="${INK}"/>${smile(50, 50, 3.5)}`,

  monkey: `
    <path d="M70 80 q20 -2 16 -24 q-2 -8 -8 -6" fill="none" stroke="#a06a44" stroke-width="5" stroke-linecap="round"/>
    <path d="M34 92 V76 h11 v16 Z M55 92 V76 h11 v16 Z" fill="#8f5d3b"/>
    <ellipse cx="50" cy="72" rx="20" ry="17" fill="#a06a44"/><ellipse cx="50" cy="75" rx="12" ry="11" fill="#eccba0"/>
    <circle cx="27" cy="40" r="9" fill="#a06a44"/><circle cx="73" cy="40" r="9" fill="#a06a44"/><circle cx="27" cy="40" r="5" fill="#eccba0"/><circle cx="73" cy="40" r="5" fill="#eccba0"/>
    <circle cx="50" cy="40" r="20" fill="#a06a44"/>
    <path d="M36 42 q0 -12 14 -10 q14 -2 14 10 q0 14 -14 14 q-14 0 -14 -14 Z" fill="#eccba0"/>
    ${eyes(44, 56, 39, 3.5)}${smile(50, 47, 4)}`,

  bird: `
    <path d="M44 92 v-12 M56 92 v-12" stroke="#d99a2b" stroke-width="3" stroke-linecap="round"/>
    <path d="M20 58 l-10 -6 l4 12 Z" fill="#3f86b5"/>
    <ellipse cx="50" cy="58" rx="28" ry="26" fill="#5ea6d4"/>
    <ellipse cx="52" cy="66" rx="16" ry="14" fill="#cfe6f2"/>
    <path d="M30 58 q-4 16 14 18 q-6 -10 -2 -20 Z" fill="#3f86b5"/>
    <path d="M44 34 q6 -12 10 0" fill="#3f86b5"/>
    ${eyes(44, 60, 50, 3.8)}<path d="M48 58 l4 6 l4 -6 Z" fill="#f2b134"/>`,

  peacock: `
    <g fill="#2f7d86">${[...Array(7)].map((_, i) => `<ellipse cx="50" cy="36" rx="9" ry="30" transform="rotate(${-72 + i * 24} 50 66)"/>`).join('')}</g>
    <g>${[...Array(7)].map((_, i) => { const a = (-72 + i * 24) * Math.PI / 180; return `<circle cx="${50 + 26 * Math.sin(a)}" cy="${66 - 26 * Math.cos(a)}" r="5" fill="#e8b84a"/><circle cx="${50 + 26 * Math.sin(a)}" cy="${66 - 26 * Math.cos(a)}" r="2.4" fill="#2b5c8f"/>`; }).join('')}</g>
    <path d="M45 92 v-10 M55 92 v-10" stroke="#d99a2b" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="50" cy="72" rx="12" ry="14" fill="#2b5c8f"/>
    <path d="M44 70 q-2 -22 6 -30 q8 8 6 30 Z" fill="#2b5c8f"/><circle cx="50" cy="42" r="9" fill="#2b5c8f"/>
    <path d="M50 33 l-3 -8 M50 33 l0 -9 M50 33 l3 -8" stroke="#2b5c8f" stroke-width="1.6"/><circle cx="47" cy="25" r="1.6" fill="#e8b84a"/><circle cx="50" cy="24" r="1.6" fill="#e8b84a"/><circle cx="53" cy="25" r="1.6" fill="#e8b84a"/>
    ${eyes(46.5, 53.5, 41, 2.4)}<path d="M48 45 l2 4 l2 -4 Z" fill="#f2b134"/>`,

  rabbit: `
    <ellipse cx="38" cy="18" rx="6" ry="17" fill="#efe8dc"/><ellipse cx="38" cy="19" rx="3" ry="12" fill="#e9a7a4"/>
    <ellipse cx="60" cy="18" rx="6" ry="17" fill="#efe8dc" transform="rotate(12 60 30)"/><ellipse cx="60" cy="19" rx="3" ry="12" fill="#e9a7a4" transform="rotate(12 60 30)"/>
    <circle cx="74" cy="80" r="7" fill="#fbf8f2"/>
    <ellipse cx="50" cy="74" rx="22" ry="19" fill="#efe8dc"/>
    <ellipse cx="38" cy="92" rx="9" ry="4" fill="#e2d8c8"/><ellipse cx="62" cy="92" rx="9" ry="4" fill="#e2d8c8"/>
    <circle cx="50" cy="46" r="18" fill="#efe8dc"/>
    ${eyes(43, 57, 44, 3.6)}${cheeks(38, 62, 51)}<ellipse cx="50" cy="50" rx="2.6" ry="2" fill="#e08a8a"/>${smile(50, 52, 3)}`,

  cat: `
    <path d="M72 88 q18 -4 12 -26" fill="none" stroke="#e39a4f" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="50" cy="74" rx="22" ry="18" fill="#efa65b"/>
    <ellipse cx="40" cy="92" rx="8" ry="4" fill="#e39a4f"/><ellipse cx="60" cy="92" rx="8" ry="4" fill="#e39a4f"/>
    <path d="M32 40 l2 -20 l14 12 Z M68 40 l-2 -20 l-14 12 Z" fill="#efa65b"/><path d="M35 34 l1 -9 l6 6 Z M65 34 l-1 -9 l-6 6 Z" fill="#e9a7a4"/>
    <circle cx="50" cy="44" r="19" fill="#efa65b"/>
    <path d="M44 27 l2 6 M50 26 v6 M56 27 l-2 6" stroke="#d07f37" stroke-width="2.4" stroke-linecap="round"/>
    ${eyes(43, 57, 43, 3.6)}<path d="M48 49 h4 l-2 2 Z" fill="#c9645c"/>${smile(50, 51, 3)}
    <path d="M30 48 h9 M30 53 l9 -2 M70 48 h-9 M70 53 l-9 -2" stroke="${INK}" stroke-width="1.4" opacity=".6"/>`,

  dog: `
    <path d="M72 76 q14 -4 14 -18" fill="none" stroke="#c48d5a" stroke-width="5" stroke-linecap="round"/>
    <path d="M34 92 V76 h11 v16 Z M55 92 V76 h11 v16 Z" fill="#b57d4c"/>
    <ellipse cx="50" cy="72" rx="23" ry="15" fill="#cf9864"/>
    <circle cx="50" cy="42" r="19" fill="#cf9864"/>
    <path d="M32 30 q-10 4 -8 22 q4 6 10 0 Z M68 30 q10 4 8 22 q-4 6 -10 0 Z" fill="#9b6640"/>
    <ellipse cx="50" cy="51" rx="9" ry="7" fill="#efd6b4"/>
    ${eyes(43, 57, 40, 3.6)}<ellipse cx="50" cy="47" rx="3.4" ry="2.6" fill="${INK}"/>${smile(50, 52, 3.4)}`,

  cow: `
    <path d="M30 92 V74 h11 v18 Z M60 92 V74 h11 v18 Z" fill="#e6dfd3"/>
    <ellipse cx="54" cy="68" rx="28" ry="17" fill="#f4efe6"/>
    <ellipse cx="62" cy="62" rx="8" ry="6" fill="#4a4038"/><ellipse cx="46" cy="74" rx="6" ry="4" fill="#4a4038"/>
    <path d="M30 26 q-8 -6 -10 -14 M54 26 q8 -6 10 -14" stroke="#d8c39a" stroke-width="4" stroke-linecap="round" fill="none"/>
    <ellipse cx="22" cy="34" rx="8" ry="4" fill="#e6dfd3" transform="rotate(-20 22 34)"/><ellipse cx="62" cy="34" rx="8" ry="4" fill="#e6dfd3" transform="rotate(20 62 34)"/>
    <ellipse cx="42" cy="42" rx="17" ry="18" fill="#f4efe6"/>
    <ellipse cx="42" cy="54" rx="14" ry="9" fill="#efbcb0"/><circle cx="37" cy="54" r="2" fill="#b77b70"/><circle cx="47" cy="54" r="2" fill="#b77b70"/>
    ${eyes(35, 49, 40, 3.4)}`,

  fish: `
    <path d="M70 60 l20 -16 v32 Z" fill="#e0764a"/>
    <ellipse cx="46" cy="60" rx="28" ry="20" fill="#f08e5c"/>
    <path d="M40 40 q10 -10 18 2 Z" fill="#e0764a"/>
    <path d="M52 50 q6 10 0 20 M60 52 q4 8 0 16" fill="none" stroke="#e0764a" stroke-width="3" stroke-linecap="round"/>
    ${eye(32, 56, 4.2)}${smile(28, 66, 3)}
    <circle cx="16" cy="40" r="3" fill="none" stroke="#8fbcd4" stroke-width="1.6"/><circle cx="10" cy="30" r="2" fill="none" stroke="#8fbcd4" stroke-width="1.4"/>`,

  turtle: `
    <path d="M26 88 v-8 h10 v8 Z M64 88 v-8 h10 v8 Z" fill="#94c27c"/>
    <circle cx="82" cy="66" r="11" fill="#94c27c"/>
    <path d="M14 82 q0 -36 36 -36 q36 0 36 36 Z" transform="translate(-6 0)" fill="#5f9a64"/>
    <path d="M30 82 q2 -20 14 -24 q12 4 14 24 M44 58 v-10" fill="none" stroke="#4b7f50" stroke-width="2.6"/>
    <rect x="8" y="80" width="72" height="6" rx="3" fill="#4b7f50"/>
    ${eye(84, 63, 3)}${smile(86, 70, 2.6)}`,

  frog: `
    <ellipse cx="50" cy="72" rx="28" ry="19" fill="#79b866"/>
    <ellipse cx="50" cy="76" rx="16" ry="12" fill="#c9e2a8"/>
    <ellipse cx="28" cy="90" rx="11" ry="5" fill="#68a556"/><ellipse cx="72" cy="90" rx="11" ry="5" fill="#68a556"/>
    <circle cx="36" cy="48" r="11" fill="#79b866"/><circle cx="64" cy="48" r="11" fill="#79b866"/>
    <circle cx="36" cy="47" r="7" fill="#fbf8f2"/><circle cx="64" cy="47" r="7" fill="#fbf8f2"/>
    ${eyes(37, 63, 47, 3.6)}${cheeks(34, 66, 62)}
    <path d="M38 62 Q50 72 62 62" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`,

  owl: `
    <path d="M40 92 v-6 M60 92 v-6" stroke="#d99a2b" stroke-width="3" stroke-linecap="round"/>
    <path d="M24 30 l6 -14 l10 10 Z M76 30 l-6 -14 l-10 10 Z" fill="#8c6a4a"/>
    <ellipse cx="50" cy="58" rx="28" ry="32" fill="#a3805c"/>
    <ellipse cx="50" cy="66" rx="17" ry="21" fill="#e9d6b0"/>
    <path d="M42 62 q3 3 6 0 M52 62 q3 3 6 0 M46 72 q3 3 6 0" fill="none" stroke="#c7a878" stroke-width="2"/>
    <circle cx="39" cy="42" r="10" fill="#f4ead6"/><circle cx="61" cy="42" r="10" fill="#f4ead6"/>
    ${eyes(39, 61, 42, 4.6)}<path d="M46 50 l4 7 l4 -7 Z" fill="#e0a13a"/>`,

  bear: `
    <path d="M32 92 V76 h12 v16 Z M56 92 V76 h12 v16 Z" fill="#865a3c"/>
    <ellipse cx="50" cy="72" rx="24" ry="19" fill="#9b6b47"/><ellipse cx="50" cy="76" rx="13" ry="12" fill="#d7b48c"/>
    <circle cx="32" cy="26" r="8" fill="#9b6b47"/><circle cx="68" cy="26" r="8" fill="#9b6b47"/><circle cx="32" cy="26" r="4" fill="#d7b48c"/><circle cx="68" cy="26" r="4" fill="#d7b48c"/>
    <circle cx="50" cy="42" r="20" fill="#9b6b47"/>
    <ellipse cx="50" cy="50" rx="9" ry="7" fill="#d7b48c"/>
    ${eyes(42, 58, 39, 3.6)}<ellipse cx="50" cy="47" rx="3.4" ry="2.4" fill="${INK}"/>${smile(50, 52, 3)}`,

  butterfly: `
    <ellipse cx="32" cy="44" rx="20" ry="18" fill="#e48ba6"/><ellipse cx="68" cy="44" rx="20" ry="18" fill="#e48ba6"/>
    <ellipse cx="34" cy="70" rx="14" ry="13" fill="#eebe55"/><ellipse cx="66" cy="70" rx="14" ry="13" fill="#eebe55"/>
    <circle cx="30" cy="42" r="6" fill="#f6dbe2"/><circle cx="70" cy="42" r="6" fill="#f6dbe2"/>
    <rect x="45" y="36" width="10" height="44" rx="5" fill="#5b4636"/>
    <path d="M48 36 q-6 -14 -12 -16 M52 36 q6 -14 12 -16" fill="none" stroke="#5b4636" stroke-width="2" stroke-linecap="round"/>
    <circle cx="50" cy="34" r="8" fill="#5b4636"/>${eyes(47, 53, 33, 2)}`,

  mouse: `
    <path d="M70 84 q22 0 18 -18" fill="none" stroke="#e3a7a2" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="52" cy="74" rx="22" ry="16" fill="#b9b1a6"/>
    <circle cx="28" cy="40" r="13" fill="#b9b1a6"/><circle cx="60" cy="40" r="13" fill="#b9b1a6"/><circle cx="28" cy="40" r="8" fill="#e9b3ad"/><circle cx="60" cy="40" r="8" fill="#e9b3ad"/>
    <ellipse cx="44" cy="58" rx="18" ry="16" fill="#c6bfb5"/>
    ${eyes(38, 50, 56, 3.2)}<circle cx="44" cy="66" r="2.6" fill="#d97c7c"/>
    <path d="M30 64 h8 M50 64 h8" stroke="${INK}" stroke-width="1.2" opacity=".5"/>`,

  horse: `
    <path d="M28 92 V68 h10 v24 Z M64 92 V68 h10 v24 Z" fill="#9c6a42"/>
    <ellipse cx="52" cy="64" rx="28" ry="15" fill="#b07a4e"/>
    <path d="M80 60 q12 4 10 22" fill="none" stroke="#5a3b26" stroke-width="6" stroke-linecap="round"/>
    <path d="M24 60 q-4 -22 8 -36 l18 6 q-6 14 -4 30 Z" fill="#b07a4e"/>
    <path d="M22 26 q-12 4 -12 16 q0 8 10 8 h10 q4 -10 2 -22 Z" fill="#b07a4e"/><ellipse cx="14" cy="44" rx="6" ry="5" fill="#d9b08a"/>
    <path d="M30 20 q14 2 22 18 q-6 -2 -10 2 q-2 -10 -12 -12 Z" fill="#5a3b26"/>
    <path d="M26 22 l2 -8 l4 7 Z" fill="#9c6a42"/>
    ${eye(24, 32, 3.4)}<circle cx="12" cy="44" r="1.4" fill="${INK}"/>`,

  unicorn: `
    <path d="M28 92 V68 h10 v24 Z M64 92 V68 h10 v24 Z" fill="#e9e1ee"/>
    <ellipse cx="52" cy="64" rx="28" ry="15" fill="#f7f2fa"/>
    <path d="M80 60 q14 4 10 24" fill="none" stroke="#c59be0" stroke-width="7" stroke-linecap="round"/>
    <path d="M24 60 q-4 -22 8 -36 l18 6 q-6 14 -4 30 Z" fill="#f7f2fa"/>
    <path d="M22 26 q-12 4 -12 16 q0 8 10 8 h10 q4 -10 2 -22 Z" fill="#f7f2fa"/><ellipse cx="14" cy="44" rx="6" ry="5" fill="#f0d4e0"/>
    <path d="M30 20 q14 2 22 18 q-6 -2 -10 2 q-2 -10 -12 -12 Z" fill="#c59be0"/><path d="M36 24 q8 4 10 12" fill="none" stroke="#8fc9e6" stroke-width="3"/>
    <path d="M24 20 l-2 -16 l8 14 Z" fill="#eebe55"/>
    ${eye(24, 32, 3.4)}${cheeks(20, 20, 40, 2.6)}`,

  giraffe: `
    <path d="M38 92 V70 h8 v22 Z M60 92 V70 h8 v22 Z" fill="#e3ab45"/>
    <ellipse cx="54" cy="68" rx="22" ry="13" fill="#f0c05a"/>
    <path d="M36 66 l6 -48 h10 l2 48 Z" fill="#f0c05a"/>
    <circle cx="58" cy="64" r="4" fill="#c47a3a"/><circle cx="68" cy="70" r="3" fill="#c47a3a"/><circle cx="46" cy="44" r="3" fill="#c47a3a"/><circle cx="44" cy="58" r="3.4" fill="#c47a3a"/><circle cx="48" cy="30" r="2.6" fill="#c47a3a"/>
    <path d="M40 10 v-6 M52 10 v-6" stroke="#c47a3a" stroke-width="2.6"/><circle cx="40" cy="4" r="2.6" fill="#c47a3a"/><circle cx="52" cy="4" r="2.6" fill="#c47a3a"/>
    <ellipse cx="46" cy="16" rx="12" ry="9" fill="#f0c05a"/><ellipse cx="40" cy="20" rx="7" ry="5" fill="#f4dcae"/>
    ${eye(49, 13, 2.8)}${smile(40, 21, 2.4)}`,

  dragon: `
    <path d="M70 82 q22 2 22 -16 l-6 4" fill="none" stroke="#5aa878" stroke-width="7" stroke-linecap="round"/>
    <path d="M58 50 l20 -22 l2 18 l10 -4 l-10 22 Z" fill="#9fd4b1"/>
    <path d="M34 92 V76 h12 v16 Z M56 92 V76 h12 v16 Z" fill="#5aa878"/>
    <ellipse cx="50" cy="70" rx="24" ry="20" fill="#6fbf8e"/><ellipse cx="46" cy="74" rx="13" ry="14" fill="#f2dc8c"/>
    <path d="M46 82 h8 M44 74 h10 M45 66 h8" stroke="#e3c66a" stroke-width="2"/>
    <path d="M30 22 l2 -10 l6 8 M50 18 l4 -10 l4 10" fill="#5aa878"/>
    <ellipse cx="42" cy="36" rx="20" ry="17" fill="#6fbf8e"/><ellipse cx="30" cy="44" rx="11" ry="8" fill="#8fd0a6"/>
    <circle cx="24" cy="42" r="1.6" fill="${INK}"/><circle cx="30" cy="42" r="1.6" fill="${INK}"/>
    ${eyes(40, 52, 30, 3.6)}${smile(36, 47, 4)}`,

  robot: `
    <path d="M50 14 v-8" stroke="#7d98aa" stroke-width="3"/><circle cx="50" cy="5" r="4" fill="#e2706a"/>
    <rect x="34" y="78" width="10" height="14" rx="3" fill="#7d98aa"/><rect x="56" y="78" width="10" height="14" rx="3" fill="#7d98aa"/>
    <rect x="16" y="58" width="10" height="20" rx="5" fill="#7d98aa"/><rect x="74" y="58" width="10" height="20" rx="5" fill="#7d98aa"/>
    <rect x="28" y="54" width="44" height="28" rx="8" fill="#9fb7c7"/><circle cx="50" cy="66" r="6" fill="#eebe55"/>
    <rect x="26" y="14" width="48" height="36" rx="12" fill="#9fb7c7"/>
    <rect x="32" y="22" width="36" height="20" rx="8" fill="#e9f0f3"/>
    ${eyes(42, 58, 31, 3.6)}${smile(50, 36, 3.6)}`,

  girl: person({ skin: '#c98d68', hair: '#2f2520', top: '#e2706a', bottom: '#e2706a', dress: true, pigtails: true }),
  boy: person({ skin: '#b97f5a', hair: '#2f2520', top: '#5ea6d4', bottom: '#4a5d7a' }),
  grandma: person({ skin: '#c48a66', hair: '#d8d2c8', top: '#9b6fb0', bottom: '#9b6fb0', dress: true, bun: true, bindi: true, glasses: true }),
  grandpa: person({ skin: '#b98260', hair: '#e8e3da', top: '#f1ece2', bottom: '#f1ece2', kurta: true, glasses: true, moustache: true }),
  fairy: `<ellipse cx="30" cy="54" rx="16" ry="20" fill="#bfe1ee" opacity=".9" transform="rotate(-20 30 54)"/><ellipse cx="70" cy="54" rx="16" ry="20" fill="#bfe1ee" opacity=".9" transform="rotate(20 70 54)"/>`
    + person({ skin: '#d29a74', hair: '#6b3f2a', top: '#e48ba6', bottom: '#e48ba6', dress: true })
    + `<path d="M76 62 l10 -18" stroke="#a37b4c" stroke-width="2.4" stroke-linecap="round"/><path d="M86 36 l2 5 l5 1 l-4 3 l1 5 l-4 -3 l-4 3 l1 -5 l-4 -3 l5 -1 Z" fill="#eebe55"/>`,

  star: `<path d="M50 10 l11 24 l26 3 l-19 18 l5 26 l-23 -13 l-23 13 l5 -26 l-19 -18 l26 -3 Z" fill="#eebe55" stroke="#eebe55" stroke-width="6" stroke-linejoin="round"/>${face(50, 48, 0.95)}`,
  moon: `<path d="M62 8 a40 40 0 1 0 28 66 a32 32 0 1 1 -28 -66 Z" fill="#f1dc95"/><circle cx="36" cy="66" r="5" fill="#e6cc7a"/><circle cx="28" cy="40" r="3" fill="#e6cc7a"/>${eye(40, 48, 3.6)}${cheeks(46, 46, 56, 3)}${smile(40, 58, 3.5)}`,
  sun: `<g stroke="#eea43a" stroke-width="6" stroke-linecap="round">${[...Array(10)].map((_, i) => { const a = i * 36 * Math.PI / 180; return `<path d="M${50 + 32 * Math.cos(a)} ${50 + 32 * Math.sin(a)} L${50 + 42 * Math.cos(a)} ${50 + 42 * Math.sin(a)}"/>`; }).join('')}</g><circle cx="50" cy="50" r="26" fill="#f2b84a"/>${face(50, 48, 1.1)}`,
  cloud: `<path d="M22 78 a16 16 0 0 1 4 -31 a20 20 0 0 1 38 -8 a16 16 0 0 1 18 39 Z" fill="#fbf8f2"/><path d="M22 78 h60" stroke="#e4ddd0" stroke-width="3" stroke-linecap="round"/>${face(52, 58, 0.9)}`,

  rocket: `
    <path d="M40 78 q10 22 20 0 Z" fill="#eebe55"/><path d="M44 78 q6 12 12 0 Z" fill="#e2706a"/>
    <path d="M32 70 l-10 16 l14 -4 Z M68 70 l10 16 l-14 -4 Z" fill="#c95a55"/>
    <path d="M50 6 q22 18 18 72 h-36 q-4 -54 18 -72 Z" fill="#f1ece2"/>
    <path d="M50 6 q14 10 17 26 h-34 q3 -16 17 -26 Z" fill="#e2706a"/>
    <circle cx="50" cy="48" r="9" fill="#5ea6d4"/><circle cx="50" cy="48" r="9" fill="none" stroke="#d7cfc0" stroke-width="3"/>`,
  boat: `<path d="M50 14 v56" stroke="#8b5e3c" stroke-width="3"/><path d="M52 16 l28 46 h-28 Z" fill="#f1ece2"/><path d="M48 24 l-22 38 h22 Z" fill="#e2706a"/><path d="M12 70 h76 l-10 18 h-56 Z" fill="#c97b4a"/><path d="M8 92 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#6aa8c9" stroke-width="3" stroke-linecap="round"/>`,
  kite: `<path d="M50 6 l26 30 l-26 34 l-26 -34 Z" fill="#e2706a"/><path d="M50 6 l26 30 h-52 Z" fill="#eebe55"/><path d="M50 6 v64 M24 36 h52" stroke="#f4efe6" stroke-width="2"/><path d="M50 70 q-10 8 0 14 t0 12" fill="none" stroke="#8b5e3c" stroke-width="1.8"/><path d="M44 80 l6 2 l-6 3 Z M54 88 l-6 2 l6 3 Z" fill="#5ea6d4"/>`,
  ball: `<circle cx="50" cy="62" r="30" fill="#e2706a"/><path d="M20 62 q30 -14 60 0" fill="none" stroke="#f4efe6" stroke-width="5"/><path d="M50 32 q-12 30 0 60" fill="none" stroke="#eebe55" stroke-width="5"/><ellipse cx="40" cy="48" rx="7" ry="4" fill="#fff" opacity=".35" transform="rotate(-30 40 48)"/>`,
  tree: `<path d="M44 92 l2 -36 h8 l2 36 Z" fill="#8b5e3c"/><circle cx="50" cy="38" r="26" fill="#6aa36f"/><circle cx="30" cy="50" r="15" fill="#5c9562"/><circle cx="70" cy="50" r="15" fill="#5c9562"/><circle cx="58" cy="30" r="4" fill="#e2706a"/><circle cx="38" cy="40" r="4" fill="#e2706a"/>`,
  flower: `<path d="M50 92 V54" stroke="#5c9562" stroke-width="4"/><path d="M50 78 q-16 -2 -18 -14 q14 0 18 14 Z M50 72 q16 -2 18 -14 q-14 0 -18 14 Z" fill="#6aa36f"/><g fill="#e48ba6">${[...Array(6)].map((_, i) => `<ellipse cx="50" cy="22" rx="9" ry="13" transform="rotate(${i * 60} 50 38)"/>`).join('')}</g><circle cx="50" cy="38" r="10" fill="#eebe55"/>${eyes(46.5, 53.5, 37, 1.8)}`,
  house: `<rect x="20" y="46" width="60" height="46" rx="3" fill="#e8a86b"/><path d="M12 50 L50 16 L88 50 Z" fill="#b5523b"/><rect x="42" y="64" width="16" height="28" rx="3" fill="#8b5e3c"/><rect x="26" y="58" width="12" height="12" rx="2" fill="#f2dc8c"/><rect x="62" y="58" width="12" height="12" rx="2" fill="#f2dc8c"/>`,
  car: `<path d="M14 76 v-14 q0 -8 10 -8 h8 l10 -14 h22 l12 14 h6 q10 0 10 8 v14 Z" fill="#5ea6d4"/><path d="M45 44 h18 l8 10 h-30 Z" fill="#dfeef5"/><circle cx="30" cy="78" r="9" fill="${INK}"/><circle cx="72" cy="78" r="9" fill="${INK}"/><circle cx="30" cy="78" r="3.5" fill="#d7cfc0"/><circle cx="72" cy="78" r="3.5" fill="#d7cfc0"/><circle cx="84" cy="64" r="3" fill="#eebe55"/>`,
  train: `<rect x="10" y="40" width="44" height="38" rx="6" fill="#e2706a"/><rect x="16" y="46" width="14" height="12" rx="2" fill="#dfeef5"/><rect x="34" y="46" width="14" height="12" rx="2" fill="#dfeef5"/><rect x="56" y="52" width="32" height="26" rx="6" fill="#5ea6d4"/><rect x="62" y="34" width="10" height="18" fill="#5ea6d4"/><path d="M60 34 h14" stroke="${INK}" stroke-width="3"/><circle cx="66" cy="22" r="6" fill="#e9e4da"/><circle cx="74" cy="14" r="4" fill="#e9e4da"/><circle cx="22" cy="82" r="7" fill="${INK}"/><circle cx="42" cy="82" r="7" fill="${INK}"/><circle cx="72" cy="82" r="7" fill="${INK}"/>`,
  cake: `<rect x="20" y="52" width="60" height="38" rx="6" fill="#f1d7c0"/><path d="M20 58 h60 v6 q-6 6 -12 0 q-6 6 -12 0 q-6 6 -12 0 q-6 6 -12 0 q-6 6 -12 0 Z" fill="#e48ba6"/><rect x="20" y="74" width="60" height="5" fill="#e9c3a3"/><path d="M50 52 v-12" stroke="#5ea6d4" stroke-width="4" stroke-linecap="round"/><path d="M50 26 q6 6 0 12 q-6 -6 0 -12 Z" fill="#eebe55"/>`,
};

/** A person: big head, simple body. Used for girl, boy, grandma, grandpa, fairy. */
function person({ skin, hair, top, bottom, dress, pigtails, bun, bindi, glasses, moustache, kurta }) {
  const body = dress
    ? `<path d="M36 52 h28 l10 34 h-48 Z" fill="${top}"/>`
    : kurta
      ? `<path d="M36 52 h28 l4 32 h-36 Z" fill="${top}"/><path d="M50 54 v14" stroke="#d7cfc0" stroke-width="2"/>`
      : `<rect x="36" y="52" width="28" height="24" rx="8" fill="${top}"/><rect x="38" y="72" width="24" height="12" rx="3" fill="${bottom}"/>`;
  return `
    <rect x="40" y="82" width="7" height="10" rx="3" fill="${skin}"/><rect x="53" y="82" width="7" height="10" rx="3" fill="${skin}"/>
    <ellipse cx="43" cy="92" rx="6" ry="3" fill="${INK}"/><ellipse cx="57" cy="92" rx="6" ry="3" fill="${INK}"/>
    <rect x="28" y="54" width="8" height="20" rx="4" fill="${skin}" transform="rotate(14 32 54)"/><rect x="64" y="54" width="8" height="20" rx="4" fill="${skin}" transform="rotate(-14 68 54)"/>
    ${body}
    ${pigtails ? `<circle cx="28" cy="34" r="7" fill="${hair}"/><circle cx="72" cy="34" r="7" fill="${hair}"/>` : ''}
    ${bun ? `<circle cx="50" cy="12" r="8" fill="${hair}"/>` : ''}
    <circle cx="50" cy="32" r="18" fill="${skin}"/>
    <path d="M32 32 q0 -18 18 -18 q18 0 18 18 q-6 -8 -18 -8 q-12 0 -18 8 Z" fill="${hair}"/>
    ${eyes(44, 56, 34, 3)}${cheeks(39, 61, 40, 2.6)}${smile(50, 41, 3.4)}
    ${bindi ? `<circle cx="50" cy="27" r="1.6" fill="#c9423b"/>` : ''}
    ${glasses ? `<circle cx="44" cy="34" r="5" fill="none" stroke="${INK}" stroke-width="1.4"/><circle cx="56" cy="34" r="5" fill="none" stroke="${INK}" stroke-width="1.4"/><path d="M49 34 h2" stroke="${INK}" stroke-width="1.4"/>` : ''}
    ${moustache ? `<path d="M44 40 q6 -3 12 0 q-6 2 -12 0 Z" fill="${hair}"/>` : ''}`;
}

/** SVG markup for a character id, or null if we don't draw it. */
export function castSvg(id, cls = 'cast') {
  const body = D[id];
  if (!body) return null;
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
}

export const CAST_IDS = Object.keys(D);

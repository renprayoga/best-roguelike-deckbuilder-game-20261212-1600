// art.js — every sprite is drawn here as layered SVG: no images, no network.
// Each foe shape is a little market-monster built from circles, cloaks and glows.

import { CARDS, costOf, nameOf, textOf } from './cards.js';

function eyes(x, y, gap, r = 4.5, color = '#fff7d6') {
  return `<circle cx="${x - gap}" cy="${y}" r="${r}" fill="${color}"/>
          <circle cx="${x + gap}" cy="${y}" r="${r}" fill="${color}"/>
          <circle cx="${x - gap}" cy="${y}" r="${r * 0.45}" fill="#1a1030"/>
          <circle cx="${x + gap}" cy="${y}" r="${r * 0.45}" fill="#1a1030"/>`;
}
function lantern(x, y, s, hue) {
  return `<g transform="translate(${x},${y}) scale(${s})">
    <rect x="-3" y="-26" width="6" height="7" rx="2" fill="#5a3a12"/>
    <ellipse cx="0" cy="0" rx="17" ry="21" fill="hsl(${hue},95%,62%)"/>
    <ellipse cx="0" cy="0" rx="17" ry="21" fill="url(#lampGlow)"/>
    <path d="M-17,0 Q0,7 17,0 M-15,-11 Q0,-5 15,-11 M-15,11 Q0,17 15,11" stroke="rgba(120,50,0,.55)" fill="none" stroke-width="2"/>
    <rect x="-4" y="20" width="8" height="6" rx="2" fill="#5a3a12"/></g>`;
}
const DEFS = `<defs>
  <radialGradient id="lampGlow" cx="50%" cy="45%" r="65%">
    <stop offset="0%" stop-color="rgba(255,246,200,.95)"/>
    <stop offset="55%" stop-color="rgba(255,190,80,.35)"/>
    <stop offset="100%" stop-color="rgba(255,140,40,0)"/>
  </radialGradient></defs>`;

const SHAPES = {
  moth: (h) => `
    <ellipse cx="38" cy="86" rx="34" ry="52" fill="hsl(${h},70%,55%)" transform="rotate(-24 38 86)"/>
    <ellipse cx="122" cy="86" rx="34" ry="52" fill="hsl(${h},70%,55%)" transform="rotate(24 122 86)"/>
    <circle cx="34" cy="66" r="10" fill="hsl(${h + 40},90%,72%)"/><circle cx="126" cy="66" r="10" fill="hsl(${h + 40},90%,72%)"/>
    <ellipse cx="80" cy="104" rx="26" ry="46" fill="hsl(${h},55%,34%)"/>
    <circle cx="80" cy="58" r="24" fill="hsl(${h},60%,42%)"/>
    <path d="M66,40 Q50,12 34,16 M94,40 Q110,12 126,16" stroke="hsl(${h},70%,70%)" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${eyes(80, 56, 10, 6)}<path d="M70,72 Q80,79 90,72" stroke="#1a1030" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  kettle: (h) => `
    <ellipse cx="80" cy="108" rx="48" ry="42" fill="hsl(${h},45%,42%)"/>
    <path d="M118,96 Q152,84 148,60 Q132,74 116,80Z" fill="hsl(${h},50%,34%)"/>
    <path d="M44,92 Q14,86 20,116 Q34,124 46,112Z" fill="hsl(${h},50%,34%)"/>
    <rect x="62" y="52" width="36" height="14" rx="6" fill="hsl(${h},55%,30%)"/>
    <circle cx="80" cy="48" r="9" fill="hsl(${h},80%,60%)"/>
    <path d="M52,44 q6,-14 0,-24 M80,42 q6,-14 0,-24 M108,44 q6,-14 0,-24" stroke="rgba(220,240,255,.8)" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${eyes(80, 102, 15, 6)}<ellipse cx="80" cy="126" rx="12" ry="7" fill="#2a1408"/>`,
  ghost: (h) => `
    <path d="M38,150 L38,84 Q38,34 80,34 Q122,34 122,84 L122,150 L106,134 L92,150 L80,136 L66,150 L52,134Z"
      fill="hsl(${h},45%,82%)" opacity=".94"/>
    <path d="M38,96 Q14,104 22,124 M122,96 Q146,104 138,124" stroke="hsl(${h},45%,82%)" stroke-width="13" fill="none" stroke-linecap="round"/>
    ${eyes(80, 80, 14, 6, '#20304d')}<ellipse cx="80" cy="106" rx="10" ry="14" fill="#20304d"/>
    <circle cx="56" cy="98" r="7" fill="rgba(255,140,170,.55)"/><circle cx="104" cy="98" r="7" fill="rgba(255,140,170,.55)"/>`,
  fox: (h) => `
    <path d="M44,58 L34,14 L70,40Z M116,58 L126,14 L90,40Z" fill="hsl(${h},80%,48%)"/>
    <path d="M48,52 L42,26 L64,42Z M112,52 L118,26 L96,42Z" fill="#3a1c10"/>
    <ellipse cx="80" cy="86" rx="44" ry="42" fill="hsl(${h},82%,55%)"/>
    <path d="M44,96 Q80,150 116,96 Q100,128 80,130 Q60,128 44,96Z" fill="#fdf0dc"/>
    <ellipse cx="80" cy="112" rx="9" ry="7" fill="#2a1408"/>
    ${eyes(80, 82, 17, 5.5)}
    <path d="M52,150 Q80,132 108,150 L112,168 L48,168Z" fill="hsl(170,45%,32%)"/>
    ${lantern(128, 128, 0.8, 42)}`,
  golem: (h) => `
    <rect x="42" y="66" width="76" height="84" rx="26" fill="hsl(${h},65%,58%)"/>
    <rect x="16" y="78" width="28" height="66" rx="14" fill="hsl(${h},60%,48%)"/>
    <rect x="116" y="78" width="28" height="66" rx="14" fill="hsl(${h},60%,48%)"/>
    <circle cx="80" cy="48" r="27" fill="hsl(${h},68%,64%)"/>
    <path d="M80,21 q4,-16 14,-18 q-2,12 -6,18Z" fill="#ffb03a"/>
    <path d="M54,96 q10,8 4,20 M104,88 q-8,10 -2,22" stroke="rgba(140,80,10,.6)" stroke-width="4" fill="none"/>
    ${eyes(80, 48, 11, 5)}<path d="M68,64 h24" stroke="#4a2c08" stroke-width="4" stroke-linecap="round"/>`,
  wraith: (h) => `
    <path d="M16,74 Q80,6 144,74 Q118,58 104,76 Q90,58 80,76 Q68,58 54,76 Q40,58 16,74Z" fill="hsl(${h},55%,42%)"/>
    <path d="M80,44 L80,10" stroke="#c9b8ff" stroke-width="4" stroke-linecap="round"/>
    <path d="M52,150 L58,92 Q80,74 102,92 L108,150 L94,136 L80,150 L66,136Z" fill="hsl(${h},45%,26%)"/>
    ${eyes(80, 100, 12, 5.5, '#d9ccff')}<ellipse cx="80" cy="120" rx="7" ry="10" fill="#120a2a"/>`,
  drum: (h) => `
    <ellipse cx="80" cy="106" rx="52" ry="46" fill="hsl(${h},62%,44%)"/>
    <ellipse cx="80" cy="66" rx="52" ry="17" fill="#f3dfae"/>
    <path d="M30,84 L130,128 M130,84 L30,128" stroke="rgba(60,10,20,.55)" stroke-width="5"/>
    <path d="M34,44 L66,78 M126,44 L94,78" stroke="#8a6420" stroke-width="7" stroke-linecap="round"/>
    <circle cx="32" cy="40" r="10" fill="#f3dfae"/><circle cx="128" cy="40" r="10" fill="#f3dfae"/>
    ${eyes(80, 104, 16, 6)}<path d="M62,128 Q80,118 98,128" stroke="#2a0a12" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M52,58 l-8,-20 M108,58 l8,-20" stroke="hsl(${h},70%,60%)" stroke-width="7" stroke-linecap="round"/>`,
  mime: (h) => `
    <circle cx="80" cy="66" r="38" fill="#f6f1e6"/>
    <path d="M42,60 Q80,20 118,60 L118,48 Q80,8 42,48Z" fill="hsl(${h},40%,22%)"/>
    <rect x="64" y="8" width="32" height="30" rx="4" fill="hsl(${h},40%,22%)"/>
    ${eyes(80, 66, 14, 5, '#20304d')}
    <path d="M64,88 Q80,78 96,88" stroke="#c22e4a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M48,150 L58,104 L102,104 L112,150Z" fill="hsl(${h},45%,34%)"/>
    <path d="M58,104 L80,126 L102,104" stroke="#f6f1e6" stroke-width="6" fill="none"/>`,
  eater: (h) => `
    <ellipse cx="80" cy="104" rx="50" ry="48" fill="hsl(${h},45%,30%)"/>
    <path d="M36,96 Q80,60 124,96 Q80,142 36,96Z" fill="#0e2418"/>
    <path d="M48,88 l8,14 l8,-14 l8,14 l8,-14 l8,14 l8,-14 l8,12" stroke="#fdf3d8" stroke-width="5" fill="none" stroke-linejoin="round"/>
    <path d="M56,118 l7,-11 l7,11 l7,-11 l7,11 l7,-11" stroke="#fdf3d8" stroke-width="4" fill="none" stroke-linejoin="round"/>
    ${eyes(80, 58, 20, 6, '#b9ffe9')}
    ${lantern(80, 96, 0.55, 42)}`,
  counter: (h) => `
    <path d="M44,150 L52,84 Q80,64 108,84 L116,150Z" fill="hsl(${h},50%,32%)"/>
    <circle cx="80" cy="58" r="30" fill="hsl(${h},45%,72%)"/>
    <path d="M50,50 Q80,18 110,50 L104,34 Q80,16 56,34Z" fill="hsl(${h},60%,24%)"/>
    ${eyes(80, 58, 12, 5)}<path d="M70,76 Q80,82 90,76" stroke="#1a1030" stroke-width="3" fill="none"/>
    <rect x="52" y="98" width="56" height="38" rx="6" fill="#8a6420"/>
    <path d="M58,108 h44 M58,118 h44 M58,128 h44" stroke="#f3dfae" stroke-width="3"/>
    <circle cx="66" cy="108" r="4" fill="#37e0c8"/><circle cx="88" cy="118" r="4" fill="#ffc94d"/><circle cx="74" cy="128" r="4" fill="#ff6b8a"/>`,
  widow: (h) => `
    <path d="M40,156 L56,70 Q80,48 104,70 L120,156Z" fill="hsl(${h},45%,24%)"/>
    <circle cx="80" cy="52" r="27" fill="hsl(${h},35%,78%)"/>
    <path d="M48,44 Q80,4 112,44 L106,66 Q80,40 54,66Z" fill="hsl(${h},50%,18%)"/>
    ${eyes(80, 52, 11, 5, '#2a1030')}<path d="M70,68 Q80,62 90,68" stroke="#7a1e4a" stroke-width="3.5" fill="none"/>
    ${lantern(34, 108, 0.9, 300)}${lantern(126, 108, 0.9, 300)}
    <path d="M62,96 h36 M66,112 h28" stroke="rgba(255,255,255,.35)" stroke-width="3"/>`,
  colossus: (h) => `
    <rect x="36" y="58" width="88" height="96" rx="18" fill="hsl(${h},55%,42%)"/>
    <rect x="8" y="70" width="30" height="80" rx="14" fill="hsl(${h},50%,34%)"/>
    <rect x="122" y="70" width="30" height="80" rx="14" fill="hsl(${h},50%,34%)"/>
    <rect x="54" y="18" width="52" height="46" rx="12" fill="hsl(${h},58%,50%)"/>
    <circle cx="80" cy="104" r="24" fill="hsl(${h},80%,58%)"/><circle cx="80" cy="104" r="24" fill="url(#lampGlow)"/>
    ${eyes(80, 40, 13, 5.5, '#ffe9b0')}<rect x="66" y="54" width="28" height="6" rx="3" fill="#3a2408"/>
    <path d="M44,74 h72 M44,140 h72" stroke="rgba(80,50,5,.6)" stroke-width="4"/>`,
  haggler: (h) => `
    <path d="M44,154 L54,88 Q80,70 106,88 L116,154Z" fill="hsl(${h},50%,30%)"/>
    <circle cx="80" cy="60" r="29" fill="hsl(${h},40%,70%)"/>
    <path d="M46,52 Q80,20 114,52 L122,60 Q80,40 38,60Z" fill="hsl(${h},55%,22%)"/>
    ${eyes(80, 60, 12, 5)}<path d="M66,78 Q84,86 96,74" stroke="#14302a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="118" cy="106" r="15" fill="#ffc94d"/><text x="118" y="113" font-size="17" font-weight="900" text-anchor="middle" fill="#7a4a08">¢</text>
    <path d="M52,104 q-14,6 -10,20 M108,96 q12,2 12,12" stroke="hsl(${h},40%,70%)" stroke-width="8" fill="none" stroke-linecap="round"/>`,
  king: (h) => `
    <path d="M30,168 L48,74 Q80,50 112,74 L130,168Z" fill="hsl(${h},42%,17%)"/>
    <path d="M48,74 Q80,96 112,74 L106,168 L54,168Z" fill="hsl(${h},38%,23%)"/>
    <circle cx="80" cy="52" r="30" fill="hsl(${h},30%,76%)"/>
    <path d="M50,38 L56,8 L72,30 L80,4 L88,30 L104,8 L110,38 Q80,26 50,38Z" fill="#2c2440" stroke="#574b7a" stroke-width="2"/>
    ${eyes(80, 52, 12, 5.5, '#c9b8ff')}
    <path d="M66,72 Q80,64 94,72" stroke="#241a3d" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="80" cy="116" r="17" fill="#17102e" stroke="#574b7a" stroke-width="3"/>
    <path d="M80,104 q6,10 0,18 q-6,-8 0,-18" fill="#3d2f5e"/>
    ${lantern(26, 118, 0.85, 255)}${lantern(134, 118, 0.85, 255)}`,
};

export function foeSprite(shape, hue, size = 190) {
  const draw = SHAPES[shape] || SHAPES.ghost;
  return `<svg width="${size}" height="${size * 1.08}" viewBox="0 0 160 172" aria-hidden="true">${DEFS}${draw(hue)}</svg>`;
}

export function heroSprite(size = 190) {
  return `<svg width="${size}" height="${size * 1.08}" viewBox="0 0 160 172" aria-hidden="true">${DEFS}
    <path d="M52,168 L60,96 Q80,80 100,96 L108,168Z" fill="#14586b"/>
    <path d="M60,96 Q80,112 100,96 L96,168 L64,168Z" fill="#1b7a8c"/>
    <path d="M58,112 h44" stroke="#ffc94d" stroke-width="5"/>
    <circle cx="80" cy="64" r="27" fill="#f2c79b"/>
    <path d="M52,62 Q54,30 80,30 Q106,30 108,62 Q96,44 80,46 Q64,44 52,62Z" fill="#3a2415"/>
    <circle cx="80" cy="30" r="10" fill="#3a2415"/>
    <path d="M80,20 l3,7 l7,1 l-5,5 l1,7 l-6,-3 l-6,3 l1,-7 l-5,-5 l7,-1Z" fill="#ffc94d"/>
    ${eyes(80, 64, 10, 4.5)}
    <path d="M71,78 Q80,84 89,78" stroke="#8a4a2a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="62" cy="74" r="6" fill="rgba(255,140,140,.5)"/><circle cx="98" cy="74" r="6" fill="rgba(255,140,140,.5)"/>
    <path d="M100,104 Q124,96 126,78" stroke="#f2c79b" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M60,104 Q44,116 46,134" stroke="#f2c79b" stroke-width="9" fill="none" stroke-linecap="round"/>
    ${lantern(128, 56, 1.05, 42)}
  </svg>`;
}

export function cardHtml(card, extraClass = '', dataAttrs = '') {
  const d = CARDS[card.id];
  return `<div class="card ${d.type} rarity-${d.rarity} ${extraClass}" ${dataAttrs}>
    <div class="cost">${costOf(card)}</div>
    <div class="cname">${nameOf(card)}</div>
    <div class="cart">${d.icon}</div>
    <div class="ctype">${d.type} · ${d.rarity}</div>
    <div class="ctext">${textOf(card)}</div>
    <div class="cfoot">${card.upg ? '<span class="upg">UPGRADED</span>' : 'LANTERNFALL'}</div>
  </div>`;
}

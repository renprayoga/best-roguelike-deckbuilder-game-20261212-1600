// map.js — seeded randomness and the branching night-market map.
// Fifteen rows of stalls climb to the Unlit King's throne; every path is a
// different run, and the map always shows the road ahead.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
export function randInt(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }

export const NODE_META = {
  battle: { icon: '⚔', label: 'Battle' },
  elite: { icon: '👹', label: 'Elite' },
  event: { icon: '❓', label: 'Event' },
  shop: { icon: '🛒', label: 'Shop' },
  rest: { icon: '🏮', label: 'Rest' },
  treasure: { icon: '🎁', label: 'Treasure' },
  boss: { icon: '👑', label: 'THE UNLIT KING' },
  start: { icon: '🚪', label: 'Market Gate' },
};

const ROWS = 15;
const COLS = 7;

// Weighted node type for a row, with the market's rhythm: a treasure at the
// halfway landing, a rest before the throne, elites only once you are warm.
function typeForRow(row, rng) {
  if (row === 0) return 'battle';
  if (row === 7) return 'treasure';
  if (row === ROWS - 2) return 'rest';
  const roll = rng();
  if (row >= 4 && roll < 0.14) return 'elite';
  if (roll < 0.30) return 'event';
  if (roll < 0.42) return 'shop';
  if (roll < 0.52) return 'rest';
  return 'battle';
}

export function generateMap(rng) {
  const nodes = [];
  const byRow = [];
  let id = 0;
  for (let row = 0; row < ROWS; row++) {
    const count = row === ROWS - 1 ? 1 : randInt(rng, 3, 4);
    const cols = shuffle(rng, [0, 1, 2, 3, 4, 5, 6]).slice(0, count).sort((x, y) => x - y);
    const rowNodes = cols.map((col) => {
      const node = {
        id: id++, row, col,
        x: 8 + (col / (COLS - 1)) * 84 + (rng() * 4 - 2),
        y: row, type: row === ROWS - 1 ? 'boss' : typeForRow(row, rng),
        next: [], done: false,
      };
      nodes.push(node);
      return node;
    });
    byRow.push(rowNodes);
  }
  // Link each node to 1-2 nearest nodes in the row above; guarantee every
  // node above is reachable from somewhere below.
  for (let row = 0; row < ROWS - 1; row++) {
    const here = byRow[row], above = byRow[row + 1];
    for (const node of here) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1].id);
    }
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.id))) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        nearest.next.push(up.id);
      }
    }
    for (const node of here) node.next = [...new Set(node.next)];
  }
  return { nodes, byRow, rows: ROWS, startIds: byRow[0].map((n) => n.id) };
}

export function nodeById(map, id) { return map.nodes.find((n) => n.id === id); }

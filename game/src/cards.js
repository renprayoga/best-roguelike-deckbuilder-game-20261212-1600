// cards.js — the lantern-keeper's card pool: 36 original cards built around Glow.
// Glow is borrowed light: Skills kindle it, Kindle attacks spend its shine as damage,
// and Dim enemies hit softer while your lantern burns bright.

let nextUid = 1;
export function makeCard(id, upgraded = false) {
  return { uid: nextUid++, id, upg: upgraded };
}
export function defOf(card) { return CARDS[card.id]; }
export function costOf(card) {
  const d = CARDS[card.id];
  return card.upg && d.upCost !== undefined ? d.upCost : d.cost;
}
export function nameOf(card) { return CARDS[card.id].name + (card.upg ? '+' : ''); }

// fx keys read by the combat engine: dmg, hits, aoe, block, draw, energy, glow,
// kindle (bonus damage per Glow), spendGlow, smoulder, dim, cracked, bright,
// heal, waxNext (block next turn), exhaust, selfHp.
export const CARDS = {
  // ---- starter ----
  spark_strike: { name: 'Spark Strike', cost: 1, type: 'attack', rarity: 'starter', icon: '✦',
    text: 'Deal <b>6</b> damage.', fx: { dmg: 6 }, upText: 'Deal <b>9</b> damage.', upFx: { dmg: 9 } },
  wax_guard: { name: 'Wax Guard', cost: 1, type: 'skill', rarity: 'starter', icon: '🕯',
    text: 'Gain <b>5</b> Block. Gain <b>1 Glow</b>.', fx: { block: 5, glow: 1 },
    upText: 'Gain <b>8</b> Block. Gain <b>1 Glow</b>.', upFx: { block: 8, glow: 1 } },
  kindle: { name: 'Kindle', cost: 0, type: 'skill', rarity: 'starter', icon: '🔥',
    text: 'Gain <b>2 Glow</b>. Draw <b>1</b> card.', fx: { glow: 2, draw: 1 },
    upText: 'Gain <b>3 Glow</b>. Draw <b>1</b> card.', upFx: { glow: 3, draw: 1 } },
  lantern_swing: { name: 'Lantern Swing', cost: 2, type: 'attack', rarity: 'starter', icon: '🏮',
    text: 'Deal <b>10</b> damage. <b>Kindle:</b> +2 per Glow.', fx: { dmg: 10, kindle: 2 },
    upText: 'Deal <b>13</b> damage. <b>Kindle:</b> +3 per Glow.', upFx: { dmg: 13, kindle: 3 } },

  // ---- common attacks ----
  moth_knife: { name: 'Moth Knife', cost: 0, type: 'attack', rarity: 'common', icon: '🗡',
    text: 'Deal <b>4</b> damage.', fx: { dmg: 4 }, upText: 'Deal <b>6</b> damage.', upFx: { dmg: 6 } },
  twin_flames: { name: 'Twin Flames', cost: 1, type: 'attack', rarity: 'common', icon: '♨',
    text: 'Deal <b>4</b> damage <b>twice</b>.', fx: { dmg: 4, hits: 2 },
    upText: 'Deal <b>5</b> damage <b>twice</b>.', upFx: { dmg: 5, hits: 2 } },
  ember_toss: { name: 'Ember Toss', cost: 1, type: 'attack', rarity: 'common', icon: '☄',
    text: 'Deal <b>5</b> damage. Apply <b>3 Smoulder</b>.', fx: { dmg: 5, smoulder: 3 },
    upText: 'Deal <b>7</b> damage. Apply <b>4 Smoulder</b>.', upFx: { dmg: 7, smoulder: 4 } },
  glass_shard: { name: 'Glass Shard', cost: 1, type: 'attack', rarity: 'common', icon: '◆',
    text: 'Deal <b>7</b> damage. Apply <b>1 Cracked</b>.', fx: { dmg: 7, cracked: 1 },
    upText: 'Deal <b>9</b> damage. Apply <b>2 Cracked</b>.', upFx: { dmg: 9, cracked: 2 } },
  market_brawl: { name: 'Market Brawl', cost: 2, type: 'attack', rarity: 'common', icon: '🎪',
    text: 'Deal <b>7</b> damage to <b>ALL</b> enemies.', fx: { dmg: 7, aoe: true },
    upText: 'Deal <b>10</b> damage to <b>ALL</b> enemies.', upFx: { dmg: 10, aoe: true } },
  wick_whip: { name: 'Wick Whip', cost: 1, type: 'attack', rarity: 'common', icon: '〰',
    text: 'Deal <b>6</b> damage. Apply <b>1 Dim</b>.', fx: { dmg: 6, dim: 1 },
    upText: 'Deal <b>8</b> damage. Apply <b>2 Dim</b>.', upFx: { dmg: 8, dim: 2 } },

  // ---- common skills ----
  paper_shield: { name: 'Paper Shield', cost: 1, type: 'skill', rarity: 'common', icon: '🛡',
    text: 'Gain <b>8</b> Block.', fx: { block: 8 }, upText: 'Gain <b>11</b> Block.', upFx: { block: 11 } },
  oil_flask: { name: 'Oil Flask', cost: 0, type: 'skill', rarity: 'common', icon: '🫙',
    text: 'Gain <b>1</b> Energy. <b>Exhaust</b>.', fx: { energy: 1, exhaust: true },
    upText: 'Gain <b>2</b> Energy. <b>Exhaust</b>.', upFx: { energy: 2, exhaust: true } },
  deep_breath: { name: 'Deep Breath', cost: 1, type: 'skill', rarity: 'common', icon: '🌬',
    text: 'Draw <b>2</b> cards. Gain <b>1 Glow</b>.', fx: { draw: 2, glow: 1 },
    upText: 'Draw <b>3</b> cards. Gain <b>1 Glow</b>.', upFx: { draw: 3, glow: 1 } },
  shade_cloak: { name: 'Shade Cloak', cost: 1, type: 'skill', rarity: 'common', icon: '🌑',
    text: 'Apply <b>2 Dim</b> to <b>ALL</b> enemies.', fx: { dim: 2, aoe: true },
    upText: 'Apply <b>3 Dim</b> to <b>ALL</b> enemies.', upFx: { dim: 3, aoe: true } },
  warm_tea: { name: 'Warm Tea', cost: 1, type: 'skill', rarity: 'common', icon: '🍵',
    text: 'Heal <b>4</b> HP. Gain <b>4</b> Block.', fx: { heal: 4, block: 4 },
    upText: 'Heal <b>6</b> HP. Gain <b>6</b> Block.', upFx: { heal: 6, block: 6 } },
  second_wick: { name: 'Second Wick', cost: 1, type: 'skill', rarity: 'common', icon: '🕯',
    text: 'Gain <b>6</b> Block. Next turn gain <b>6</b> Block.', fx: { block: 6, waxNext: 6 },
    upText: 'Gain <b>8</b> Block. Next turn gain <b>8</b> Block.', upFx: { block: 8, waxNext: 8 } },

  // ---- uncommon ----
  starfall_arc: { name: 'Starfall Arc', cost: 2, type: 'attack', rarity: 'uncommon', icon: '🌠',
    text: 'Deal <b>9</b> damage. <b>Kindle:</b> +3 per Glow, then spend all Glow.',
    fx: { dmg: 9, kindle: 3, spendGlow: true },
    upText: 'Deal <b>12</b> damage. <b>Kindle:</b> +4 per Glow, then spend all Glow.',
    upFx: { dmg: 12, kindle: 4, spendGlow: true } },
  festival_dance: { name: 'Festival Dance', cost: 1, type: 'attack', rarity: 'uncommon', icon: '💃',
    text: 'Deal <b>3</b> damage <b>3 times</b>. Gain <b>1 Glow</b>.', fx: { dmg: 3, hits: 3, glow: 1 },
    upText: 'Deal <b>4</b> damage <b>3 times</b>. Gain <b>1 Glow</b>.', upFx: { dmg: 4, hits: 3, glow: 1 } },
  kiln_heart: { name: 'Kiln Heart', cost: 2, type: 'attack', rarity: 'uncommon', icon: '❤',
    text: 'Deal <b>14</b> damage. Apply <b>5 Smoulder</b>.', fx: { dmg: 14, smoulder: 5 },
    upText: 'Deal <b>18</b> damage. Apply <b>7 Smoulder</b>.', upFx: { dmg: 18, smoulder: 7 } },
  mirror_lantern: { name: 'Mirror Lantern', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🪞',
    text: 'Gain Block equal to <b>3× your Glow</b>.', fx: { blockPerGlow: 3 },
    upText: 'Gain Block equal to <b>4× your Glow</b>.', upFx: { blockPerGlow: 4 } },
  borrowed_star: { name: 'Borrowed Star', cost: 0, type: 'skill', rarity: 'uncommon', icon: '⭐',
    text: 'Gain <b>2 Glow</b>. Draw <b>2</b> cards. <b>Exhaust</b>.', fx: { glow: 2, draw: 2, exhaust: true },
    upText: 'Gain <b>3 Glow</b>. Draw <b>2</b> cards. <b>Exhaust</b>.', upFx: { glow: 3, draw: 2, exhaust: true } },
  haggle: { name: 'Haggle', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🪙',
    text: 'Gain <b>1</b> Energy. Draw <b>2</b> cards.', fx: { energy: 1, draw: 2 },
    upText: 'Gain <b>1</b> Energy. Draw <b>3</b> cards.', upFx: { energy: 1, draw: 3 } },
  iron_wax: { name: 'Iron Wax', cost: 2, type: 'skill', rarity: 'uncommon', icon: '🧱',
    text: 'Gain <b>14</b> Block.', fx: { block: 14 }, upText: 'Gain <b>18</b> Block.', upFx: { block: 18 } },
  moth_swarm: { name: 'Moth Swarm', cost: 2, type: 'attack', rarity: 'uncommon', icon: '🦋',
    text: 'Deal <b>5</b> damage to <b>ALL</b> enemies <b>twice</b>.', fx: { dmg: 5, hits: 2, aoe: true },
    upText: 'Deal <b>6</b> damage to <b>ALL</b> enemies <b>twice</b>.', upFx: { dmg: 6, hits: 2, aoe: true } },
  crack_the_dark: { name: 'Crack the Dark', cost: 1, type: 'skill', rarity: 'uncommon', icon: '⚡',
    text: 'Apply <b>2 Cracked</b> and <b>4 Smoulder</b>.', fx: { cracked: 2, smoulder: 4 },
    upText: 'Apply <b>3 Cracked</b> and <b>6 Smoulder</b>.', upFx: { cracked: 3, smoulder: 6 } },
  bright_idea: { name: 'Bright Idea', cost: 1, type: 'power', rarity: 'uncommon', icon: '💡',
    text: 'Gain <b>1 Bright</b> (your attacks deal +1).', fx: { bright: 1 },
    upText: 'Gain <b>2 Bright</b> (your attacks deal +2).', upFx: { bright: 2 } },
  everburning: { name: 'Everburning Wick', cost: 1, type: 'power', rarity: 'uncommon', icon: '♾',
    text: 'At the start of your turn, gain <b>1 Glow</b>.', fx: { powerGlow: 1 },
    upText: 'At the start of your turn, gain <b>2 Glow</b>.', upFx: { powerGlow: 2 } },
  wax_armor: { name: 'Wax Armor', cost: 2, type: 'power', rarity: 'uncommon', icon: '🐝',
    text: 'At the end of your turn, gain <b>4</b> Block.', fx: { powerBlock: 4 },
    upCost: 1, upText: 'At the end of your turn, gain <b>4</b> Block.', upFx: { powerBlock: 4 } },

  // ---- rare ----
  supernova: { name: 'Supernova', cost: 3, type: 'attack', rarity: 'rare', icon: '💥',
    text: 'Deal <b>16</b> damage to <b>ALL</b> enemies. <b>Kindle:</b> +3 per Glow.',
    fx: { dmg: 16, aoe: true, kindle: 3 },
    upText: 'Deal <b>20</b> damage to <b>ALL</b> enemies. <b>Kindle:</b> +4 per Glow.',
    upFx: { dmg: 20, aoe: true, kindle: 4 } },
  kings_lantern: { name: "King's Lantern", cost: 2, type: 'attack', rarity: 'rare', icon: '👑',
    text: 'Deal <b>8</b> damage <b>3 times</b>.', fx: { dmg: 8, hits: 3 },
    upText: 'Deal <b>10</b> damage <b>3 times</b>.', upFx: { dmg: 10, hits: 3 } },
  dawn_breaks: { name: 'Dawn Breaks', cost: 3, type: 'skill', rarity: 'rare', icon: '🌅',
    text: 'Heal <b>10</b> HP. Gain <b>12</b> Block. Gain <b>3 Glow</b>. <b>Exhaust</b>.',
    fx: { heal: 10, block: 12, glow: 3, exhaust: true },
    upText: 'Heal <b>14</b> HP. Gain <b>16</b> Block. Gain <b>3 Glow</b>. <b>Exhaust</b>.',
    upFx: { heal: 14, block: 16, glow: 3, exhaust: true } },
  thousand_lanterns: { name: 'Thousand Lanterns', cost: 2, type: 'power', rarity: 'rare', icon: '🎇',
    text: 'Whenever you play a Skill, gain <b>1 Glow</b> and deal <b>3</b> damage to a random enemy.',
    fx: { powerThousand: 1 }, upCost: 1,
    upText: 'Whenever you play a Skill, gain <b>1 Glow</b> and deal <b>3</b> damage to a random enemy.',
    upFx: { powerThousand: 1 } },
  eclipse_blade: { name: 'Eclipse Blade', cost: 1, type: 'attack', rarity: 'rare', icon: '🌒',
    text: 'Deal <b>6</b> damage. If the enemy is <b>Dim</b>, deal <b>12</b> more.',
    fx: { dmg: 6, dimBonus: 12 },
    upText: 'Deal <b>8</b> damage. If the enemy is <b>Dim</b>, deal <b>16</b> more.',
    upFx: { dmg: 8, dimBonus: 16 } },
  star_chart: { name: 'Star Chart', cost: 0, type: 'skill', rarity: 'rare', icon: '🗺',
    text: 'Draw <b>3</b> cards. Gain <b>1</b> Energy. <b>Exhaust</b>.',
    fx: { draw: 3, energy: 1, exhaust: true },
    upText: 'Draw <b>4</b> cards. Gain <b>1</b> Energy. <b>Exhaust</b>.',
    upFx: { draw: 4, energy: 1, exhaust: true } },
  heart_of_the_market: { name: 'Heart of the Market', cost: 2, type: 'power', rarity: 'rare', icon: '🎡',
    text: 'Gain <b>2 Bright</b>. At the start of your turn, draw <b>1</b> extra card.',
    fx: { bright: 2, powerDraw: 1 },
    upText: 'Gain <b>3 Bright</b>. At the start of your turn, draw <b>1</b> extra card.',
    upFx: { bright: 3, powerDraw: 1 } },
};

export const STARTER_DECK = [
  'spark_strike', 'spark_strike', 'spark_strike', 'spark_strike',
  'wax_guard', 'wax_guard', 'wax_guard', 'wax_guard',
  'kindle', 'lantern_swing',
];

export function draftPool(rarity) {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity === rarity);
}
export function textOf(card) {
  const d = CARDS[card.id];
  return card.upg && d.upText ? d.upText : d.text;
}
export function fxOf(card) {
  const d = CARDS[card.id];
  return card.upg && d.upFx ? d.upFx : d.fx;
}
export function needsTarget(card) {
  const d = CARDS[card.id];
  const fx = fxOf(card);
  if (d.type === 'attack' && !fx.aoe) return true;
  if ((fx.cracked || fx.smoulder || fx.dim) && !fx.aoe && d.type !== 'attack') return true;
  return false;
}

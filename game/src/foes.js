// foes.js — the night market's troublemakers, relics, tonics and stall-side events.
// Every enemy telegraphs its next move as an intent, so a good turn is a planned turn.

// move kinds: attack {dmg,hits} · defend {block} · buff {bright} · dim {dim: weaken you}
//             drain {dmg,stealGlow} · curse {smoulder: burn you}
export const ENEMIES = {
  moth_thief: { name: 'Moth Thief', hp: [24, 30], shape: 'moth', hue: 42, gold: [10, 18],
    moves: [ { kind: 'attack', dmg: 6, w: 3 }, { kind: 'drain', dmg: 4, stealGlow: 1, w: 2 }, { kind: 'defend', block: 7, w: 1 } ] },
  kettle_imp: { name: 'Kettle Imp', hp: [26, 34], shape: 'kettle', hue: 18, gold: [10, 20],
    moves: [ { kind: 'attack', dmg: 7, w: 3 }, { kind: 'curse', smoulder: 3, w: 2 }, { kind: 'buff', bright: 1, w: 1 } ] },
  paper_ghoul: { name: 'Paper Ghoul', hp: [30, 38], shape: 'ghost', hue: 210, gold: [12, 22],
    moves: [ { kind: 'attack', dmg: 5, hits: 2, w: 3 }, { kind: 'dim', dim: 1, w: 2 }, { kind: 'attack', dmg: 11, w: 1 } ] },
  fox_vendor: { name: 'Fox Vendor', hp: [34, 42], shape: 'fox', hue: 28, gold: [16, 28],
    moves: [ { kind: 'attack', dmg: 8, w: 3 }, { kind: 'defend', block: 10, w: 2 }, { kind: 'attack', dmg: 4, hits: 3, w: 2 } ] },
  wax_golem: { name: 'Wax Golem', hp: [44, 54], shape: 'golem', hue: 48, gold: [14, 24],
    moves: [ { kind: 'attack', dmg: 10, w: 3 }, { kind: 'defend', block: 14, w: 2 }, { kind: 'buff', bright: 2, w: 1 } ] },
  umbrella_wraith: { name: 'Umbrella Wraith', hp: [36, 44], shape: 'wraith', hue: 265, gold: [16, 26],
    moves: [ { kind: 'attack', dmg: 9, w: 3 }, { kind: 'dim', dim: 2, w: 2 }, { kind: 'drain', dmg: 6, stealGlow: 2, w: 2 } ] },
  drum_demon: { name: 'Drum Demon', hp: [40, 50], shape: 'drum', hue: 350, gold: [18, 30],
    moves: [ { kind: 'attack', dmg: 6, hits: 2, w: 3 }, { kind: 'buff', bright: 1, w: 2 }, { kind: 'attack', dmg: 15, w: 1 } ] },
  mirror_mime: { name: 'Mirror Mime', hp: [38, 46], shape: 'mime', hue: 190, gold: [18, 30],
    moves: [ { kind: 'attack', dmg: 8, w: 2 }, { kind: 'defend', block: 12, w: 2 }, { kind: 'curse', smoulder: 4, w: 2 } ] },
  lantern_eater: { name: 'Lantern Eater', hp: [48, 58], shape: 'eater', hue: 140, gold: [20, 34],
    moves: [ { kind: 'drain', dmg: 8, stealGlow: 2, w: 3 }, { kind: 'attack', dmg: 12, w: 2 }, { kind: 'defend', block: 10, w: 1 } ] },
  star_counter: { name: 'Star Counter', hp: [42, 52], shape: 'counter', hue: 230, gold: [20, 34],
    moves: [ { kind: 'attack', dmg: 7, hits: 2, w: 3 }, { kind: 'dim', dim: 1, w: 2 }, { kind: 'buff', bright: 2, w: 1 } ] },
};

export const ELITES = {
  widow_of_wicks: { name: 'Widow of Wicks', hp: [92, 104], shape: 'widow', hue: 300, gold: [55, 75],
    moves: [ { kind: 'attack', dmg: 9, hits: 2, w: 3 }, { kind: 'curse', smoulder: 5, w: 2 },
             { kind: 'defend', block: 16, w: 2 }, { kind: 'buff', bright: 2, w: 1 } ] },
  brass_colossus: { name: 'Brass Colossus', hp: [110, 124], shape: 'colossus', hue: 36, gold: [60, 85],
    moves: [ { kind: 'attack', dmg: 16, w: 3 }, { kind: 'defend', block: 20, w: 2 },
             { kind: 'attack', dmg: 7, hits: 3, w: 2 }, { kind: 'buff', bright: 2, w: 1 } ] },
  the_haggler: { name: 'The Haggler', hp: [86, 98], shape: 'haggler', hue: 165, gold: [70, 95],
    moves: [ { kind: 'drain', dmg: 10, stealGlow: 3, w: 3 }, { kind: 'attack', dmg: 8, hits: 2, w: 2 },
             { kind: 'dim', dim: 2, w: 2 }, { kind: 'defend', block: 14, w: 1 } ] },
};

export const BOSS = {
  name: 'THE UNLIT KING', hp: [185, 185], shape: 'king', hue: 255, gold: [150, 150],
  moves: [ { kind: 'attack', dmg: 13, hits: 2, w: 3 }, { kind: 'drain', dmg: 11, stealGlow: 3, w: 2 },
           { kind: 'curse', smoulder: 6, w: 2 }, { kind: 'defend', block: 24, w: 2 },
           { kind: 'buff', bright: 2, w: 1 }, { kind: 'attack', dmg: 26, w: 2 } ],
};

// Encounter tables by depth: early stalls are gentle, deep stalls bite.
export function encounterFor(row, rng) {
  const early = [['moth_thief'], ['kettle_imp'], ['moth_thief', 'kettle_imp'], ['paper_ghoul']];
  const mid = [['fox_vendor'], ['paper_ghoul', 'moth_thief'], ['wax_golem'], ['umbrella_wraith', 'kettle_imp'], ['drum_demon']];
  const late = [['lantern_eater'], ['mirror_mime', 'fox_vendor'], ['star_counter', 'paper_ghoul'],
                ['drum_demon', 'umbrella_wraith'], ['wax_golem', 'lantern_eater']];
  const table = row <= 4 ? early : row <= 9 ? mid : late;
  return table[Math.floor(rng() * table.length)].slice();
}
export function eliteFor(rng) {
  const ids = Object.keys(ELITES);
  return [ids[Math.floor(rng() * ids.length)]];
}

export const RELICS = {
  brass_key: { name: 'Brass Market Key', icon: '🗝', text: 'Start each combat with <b>2 Glow</b>.' },
  oil_lamp: { name: 'Bottomless Oil Lamp', icon: '🪔', text: 'Gain <b>1 extra Energy</b> on your first turn of each combat.' },
  moth_charm: { name: 'Moth Charm', icon: '🦋', text: 'Draw <b>1 extra card</b> on your first turn of each combat.' },
  wax_heart: { name: 'Wax Heart', icon: '💛', text: 'Raise max HP by <b>12</b> and heal 12.' },
  ember_ring: { name: 'Ember Ring', icon: '💍', text: 'Your <b>Smoulder</b> ticks for <b>+2</b> damage.' },
  glass_slipper: { name: 'Glass Slipper', icon: '👠', text: 'Start each combat with <b>8 Block</b>.' },
  star_purse: { name: 'Star Purse', icon: '👛', text: 'Gain <b>25% more gold</b> from battles.' },
  twin_wick: { name: 'Twin Wick', icon: '🕯', text: 'Your <b>Kindle</b> bonuses are <b>+1 per Glow</b> stronger.' },
  night_owl: { name: 'Night Owl Feather', icon: '🦉', text: 'Rest sites heal <b>50% more</b>.' },
  kings_coin: { name: "King's Coin", icon: '🪙', text: 'Shop prices are <b>20% lower</b>.' },
  firefly_jar: { name: 'Firefly Jar', icon: '🫙', text: 'At the start of your turn, gain <b>1 Glow</b>.' },
  iron_fan: { name: 'Iron Fan', icon: '🪭', text: 'Start each combat with <b>1 Bright</b>.' },
};

export const TONICS = {
  fire_tonic: { name: 'Fire Tonic', icon: '🧪', text: 'Deal 14 damage to a random enemy.', price: 42 },
  wax_tonic: { name: 'Wax Tonic', icon: '🍯', text: 'Gain 14 Block.', price: 38 },
  glow_tonic: { name: 'Glow Tonic', icon: '✨', text: 'Gain 3 Glow and 1 Energy.', price: 45 },
  heart_tonic: { name: 'Heart Tonic', icon: '❤', text: 'Heal 12 HP.', price: 50 },
};

export const EVENTS = [
  { id: 'star_seller', icon: '🌟', title: 'The Star Seller',
    text: 'A hooded seller opens a velvet box. Inside, a bottled star hums against the glass. "One wish, keeper. Choose how you pay."',
    choices: [
      { label: 'Pay 60 gold — take the star', hint: 'Gain a random Rare card', fx: 'star_buy' },
      { label: 'Trade a memory', hint: 'Lose 8 max HP, gain a relic', fx: 'star_memory' },
      { label: 'Walk away', hint: 'Nothing happens', fx: 'leave' } ] },
  { id: 'wax_shrine', icon: '🕯', title: 'Shrine of Melted Wax',
    text: 'A thousand candles have melted into one warm pool. Your reflection in the wax looks older — and braver.',
    choices: [
      { label: 'Dip your lantern', hint: 'Upgrade a random card', fx: 'shrine_upgrade' },
      { label: 'Drink the warm wax', hint: 'Heal 18 HP', fx: 'shrine_heal' },
      { label: 'Scoop up coins', hint: 'Gain 55 gold, lose 6 HP', fx: 'shrine_gold' } ] },
  { id: 'moth_parliament', icon: '🦋', title: 'The Moth Parliament',
    text: 'Hundreds of moths debate in whispers around a streetlamp. Their speaker bows: "Keeper of light, we offer our wings."',
    choices: [
      { label: 'Accept their wings', hint: 'Remove a card from your deck', fx: 'moth_remove' },
      { label: 'Ask for their secrets', hint: 'Gain a random Uncommon card', fx: 'moth_card' },
      { label: 'Bow and leave', hint: 'Heal 6 HP', fx: 'moth_heal' } ] },
  { id: 'mirror_stall', icon: '🪞', title: 'The Mirror Stall',
    text: 'Every mirror shows you mid-battle, winning. One mirror shows you losing. The stallkeeper grins: "Pick a future."',
    choices: [
      { label: 'The winning mirror', hint: 'Gain a relic, lose 10 HP', fx: 'mirror_relic' },
      { label: 'The losing mirror', hint: 'Gain 90 gold', fx: 'mirror_gold' },
      { label: 'Cover the mirrors', hint: 'Upgrade a random card', fx: 'mirror_upgrade' } ] },
  { id: 'tea_house', icon: '🍵', title: 'Grandmother\'s Tea House',
    text: 'Steam, cinnamon, and a grandmother who insists you look thin. "Sit. Eat. Then go save the market."',
    choices: [
      { label: 'Eat everything', hint: 'Heal 24 HP', fx: 'tea_heal' },
      { label: 'Ask for her recipe', hint: 'Add Warm Tea+ to your deck', fx: 'tea_card' },
      { label: 'Help wash dishes', hint: 'Gain 40 gold and heal 8', fx: 'tea_help' } ] },
];
